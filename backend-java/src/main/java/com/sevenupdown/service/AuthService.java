package com.sevenupdown.service;

import com.sevenupdown.dto.*;
import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.RefreshToken;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.exception.ConflictException;
import com.sevenupdown.exception.ForbiddenException;
import com.sevenupdown.exception.NotFoundException;
import com.sevenupdown.exception.UnauthorizedException;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.RefreshTokenRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import com.sevenupdown.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OperationsWalletService operationsWalletService;
    private final GameConfigRepository gameConfigRepository;
    private final long initialPlayerBalance;

    public AuthService(
        UserRepository userRepository,
        RefreshTokenRepository refreshTokenRepository,
        WalletTransactionRepository walletTransactionRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        OperationsWalletService operationsWalletService,
        GameConfigRepository gameConfigRepository,
        @Value("${app.game.initial-player-balance:5000}") long initialPlayerBalance
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.operationsWalletService = operationsWalletService;
        this.gameConfigRepository = gameConfigRepository;
        this.initialPlayerBalance = initialPlayerBalance;
    }

    public AuthResponse registerPlayer(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("PASSWORD_MISMATCH", "Password and confirm password do not match.");
        }

        String normalizedName = request.name().trim();
        String normalizedPhone = normalizePhone(request.phoneNumber());

        if (userRepository.existsByPhoneNumber(normalizedPhone)) {
            throw new ConflictException("PHONE_EXISTS", "An account with this phone number already exists.");
        }

        String uniqueUsername = resolveUniqueUsername(normalizedName);

        long startingBalance = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .map(GameConfig::getDefaultStartingCoins)
            .orElse(initialPlayerBalance);

        User user = new User();
        user.setUsername(uniqueUsername);
        user.setEmail(normalizedPhone + "@phone.local");
        user.setPhoneNumber(normalizedPhone);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.PLAYER);
        user.setCoinBalance(startingBalance);
        user.setActive(true);
        user = userRepository.save(user);

        if (startingBalance > 0) {
            WalletTransaction welcomeTx = new WalletTransaction();
            welcomeTx.setUserId(user.getId());
            welcomeTx.setType(TransactionType.ADMIN_ADJUSTMENT);
            welcomeTx.setAmount(startingBalance);
            welcomeTx.setBalanceBefore(0L);
            welcomeTx.setBalanceAfter(startingBalance);
            welcomeTx.setDescription("Welcome virtual coin bonus");
            walletTransactionRepository.save(welcomeTx);
        }

        return issueTokens(user);
    }

    public AuthResponse createGuestSession() {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String uniqueUsername = resolveUniqueUsername("player_" + suffix);
        long startingBalance = gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)
            .map(GameConfig::getDefaultStartingCoins)
            .orElse(initialPlayerBalance);

        User user = new User();
        user.setUsername(uniqueUsername);
        user.setEmail(uniqueUsername + "@guest.local");
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setRole(Role.PLAYER);
        user.setCoinBalance(startingBalance);
        user.setActive(true);
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);

        if (startingBalance > 0) {
            WalletTransaction welcomeTx = new WalletTransaction();
            welcomeTx.setUserId(user.getId());
            welcomeTx.setType(TransactionType.ADMIN_ADJUSTMENT);
            welcomeTx.setAmount(startingBalance);
            welcomeTx.setBalanceBefore(0L);
            welcomeTx.setBalanceAfter(startingBalance);
            welcomeTx.setDescription("Welcome virtual coin bonus");
            walletTransactionRepository.save(welcomeTx);
        }

        return issueTokens(user);
    }

    public AuthResponse loginPlayer(LoginRequest request) {
        User user = authenticate(request);
        if (user.getRole() != Role.PLAYER) {
            throw new ForbiddenException("ROLE_MISMATCH", "Please use the admin portal to sign in as an administrator.");
        }
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);
        return issueTokens(user);
    }

    public AuthResponse loginAdmin(LoginRequest request) {
        User user = authenticate(request);
        if (user.getRole() == null || !user.getRole().isAdminConsoleRole()) {
            throw new ForbiddenException("ADMIN_ONLY", "Administrator privileges are required to sign in here.");
        }
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);
        return issueTokens(user);
    }

    public AuthResponse refresh(RefreshTokenRequest request) {
        Claims claims;
        try {
            claims = jwtService.parseRefreshToken(request.refreshToken());
        } catch (JwtException | IllegalArgumentException e) {
            throw new UnauthorizedException("INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
        }

        String tokenHash = jwtService.hashToken(request.refreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHashAndRevokedFalse(tokenHash)
            .orElseThrow(() -> new UnauthorizedException("INVALID_REFRESH_TOKEN", "Refresh token has been revoked or does not exist."));

        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevoked(true);
            refreshTokenRepository.save(stored);
            throw new UnauthorizedException("EXPIRED_REFRESH_TOKEN", "Refresh token has expired.");
        }

        UUID userId = jwtService.extractUserId(claims);
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new UnauthorizedException("USER_NOT_FOUND", "User account no longer exists."));

        if (!user.isActive()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "This account has been deactivated.");
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);
        return issueTokens(user);
    }

    public void logout(LogoutRequest request) {
        String tokenHash = jwtService.hashToken(request.refreshToken());
        refreshTokenRepository.findByTokenHashAndRevokedFalse(tokenHash).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    public UserProfileResponse getProfile(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
        return toProfile(user);
    }

    private User authenticate(LoginRequest request) {
        User user;
        if (request.phoneNumber() != null && !request.phoneNumber().isBlank()) {
            String normalizedPhone = normalizePhone(request.phoneNumber());
            if (!normalizedPhone.matches("^[0-9]{10}$")) {
                throw new BadRequestException("INVALID_PHONE", "Phone number must be exactly 10 digits.");
            }
            user = userRepository.findByPhoneNumber(normalizedPhone)
                .orElseThrow(() -> new UnauthorizedException("INVALID_CREDENTIALS", "Invalid phone number or password."));
        } else if (request.email() != null && !request.email().isBlank()) {
            user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password."));
        } else {
            throw new BadRequestException("MISSING_IDENTIFIER", "Phone number or email is required.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("INVALID_CREDENTIALS", "Invalid phone number or password.");
        }

        if (!user.isActive()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Your account has been deactivated. Contact support.");
        }

        return user;
    }

    public AuthResponse launchSession(LaunchSessionRequest request) {
        String partner = (request.partnerCode() != null && !request.partnerCode().isBlank())
            ? request.partnerCode().trim().toUpperCase()
            : "DEFAULT";
        String externalId = (request.userId() != null && !request.userId().isBlank())
            ? request.userId().trim()
            : (request.username() != null && !request.username().isBlank()
                ? request.username().trim()
                : request.token().trim().substring(0, Math.min(16, request.token().trim().length())));

        String syntheticEmail = (externalId + "@" + partner + ".ops.local")
            .toLowerCase()
            .replaceAll("[^a-z0-9@._-]", "_");

        User user = userRepository.findByEmailIgnoreCase(syntheticEmail).orElse(null);
        long startingBalance = initialPlayerBalance;
        boolean useOpsBalance = operationsWalletService != null
            && operationsWalletService.isEnabled()
            && request.partnerCode() != null && !request.partnerCode().isBlank();
        if (useOpsBalance) {
            startingBalance = operationsWalletService.fetchInitialBalance(request.token().trim(), partner);
        }

        if (user == null) {
            String displayName = (request.username() != null && !request.username().isBlank())
                ? request.username().trim()
                : "Player_" + externalId;

            User created = new User();
            created.setUsername(resolveUniqueUsername(displayName));
            created.setEmail(syntheticEmail);
            created.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            created.setRole(Role.PLAYER);
            created.setCoinBalance(startingBalance);
            created.setOpsToken(request.token().trim());
            created.setOpsPartnerCode(partner);
            created.setOpsGid(request.gid());
            created.setActive(true);
            user = userRepository.save(created);

            if (startingBalance > 0) {
                WalletTransaction welcomeTx = new WalletTransaction();
                welcomeTx.setUserId(user.getId());
                welcomeTx.setType(TransactionType.ADMIN_ADJUSTMENT);
                welcomeTx.setAmount(startingBalance);
                welcomeTx.setBalanceBefore(0L);
                welcomeTx.setBalanceAfter(startingBalance);
                welcomeTx.setDescription("Launch session virtual coin balance (" + partner + ")");
                walletTransactionRepository.save(welcomeTx);
            }
        } else {
            if (!user.isActive()) {
                throw new ForbiddenException("ACCOUNT_DISABLED", "Your account has been deactivated. Contact support.");
            }
            user.setOpsToken(request.token().trim());
            user.setOpsPartnerCode(partner);
            user.setOpsGid(request.gid());
            if (useOpsBalance) {
                user.setCoinBalance(startingBalance);
            }
            user = userRepository.save(user);
        }

        return issueTokens(user);
    }

    private String normalizePhone(String raw) {
        return raw.trim().replaceAll("[\\s\\-()]", "");
    }

    private String resolveUniqueUsername(String name) {
        if (!userRepository.existsByUsernameIgnoreCase(name)) {
            return name;
        }
        return name + "_" + UUID.randomUUID().toString().substring(0, 4);
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        RefreshToken entity = new RefreshToken();
        entity.setUserId(user.getId());
        entity.setTokenHash(jwtService.hashToken(refreshToken));
        entity.setExpiresAt(jwtService.getRefreshExpiryInstant());
        entity.setRevoked(false);
        refreshTokenRepository.save(entity);

        return new AuthResponse(
            accessToken,
            refreshToken,
            jwtService.getAccessExpirationSeconds(),
            toProfile(user)
        );
    }

    public static UserProfileResponse toProfile(User user) {
        return new UserProfileResponse(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getRole(),
            user.getCoinBalance(),
            user.isActive(),
            user.getCreatedAt()
        );
    }
}
