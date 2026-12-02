package com.sevenupdown.config;

import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository userRepository;
    private final GameConfigRepository gameConfigRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final String adminEmail;
    private final String adminPassword;
    private final String playerEmail;
    private final String playerPassword;

    public DemoDataSeeder(
        UserRepository userRepository,
        GameConfigRepository gameConfigRepository,
        WalletTransactionRepository walletTransactionRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.enabled:false}") boolean seedEnabled,
        @Value("${app.seed.admin-email:admin@example.com}") String adminEmail,
        @Value("${app.seed.admin-password:change_me}") String adminPassword,
        @Value("${app.seed.player-email:player@example.com}") String playerEmail,
        @Value("${app.seed.player-password:change_me}") String playerPassword
    ) {
        this.userRepository = userRepository;
        this.gameConfigRepository = gameConfigRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.playerEmail = playerEmail;
        this.playerPassword = playerPassword;
    }

    @Override
    public void run(String... args) {
        if (!gameConfigRepository.existsById(GameConfig.DEFAULT_CONFIG_ID)) {
            GameConfig config = new GameConfig();
            config.setId(GameConfig.DEFAULT_CONFIG_ID);
            config.setMinStake(50L);
            config.setMaxStake(10000L);
            config.setStakeStep(50L);
            config.setLowMultiplier(2);
            config.setSevenMultiplier(3);
            config.setHighMultiplier(2);
            config.setGameEnabled(true);
            config.setUpdatedBy("SYSTEM");
            gameConfigRepository.save(config);
        }

        if (!seedEnabled) {
            return;
        }

        if (!userRepository.existsByEmailIgnoreCase(adminEmail)) {
            User admin = new User();
            admin.setUsername("admin");
            admin.setEmail(adminEmail.toLowerCase());
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            admin.setCoinBalance(0L);
            admin.setActive(true);
            userRepository.save(admin);
            log.info("Seeded demo admin user for {}", adminEmail);
        }

        userRepository.findByEmailIgnoreCase(playerEmail).ifPresentOrElse(existingPlayer -> {
            boolean updated = false;
            if (!"9999999999".equals(existingPlayer.getPhoneNumber())) {
                existingPlayer.setPhoneNumber("9999999999");
                updated = true;
            }
            if (!passwordEncoder.matches(playerPassword, existingPlayer.getPasswordHash())) {
                existingPlayer.setPasswordHash(passwordEncoder.encode(playerPassword));
                updated = true;
            }
            if (updated) {
                userRepository.save(existingPlayer);
                log.info("Updated demo player credentials for phone 9999999999");
            }
        }, () -> {
            User player = new User();
            player.setUsername("lucky_player");
            player.setEmail(playerEmail.toLowerCase());
            player.setPhoneNumber("9999999999");
            player.setPasswordHash(passwordEncoder.encode(playerPassword));
            player.setRole(Role.PLAYER);
            player.setCoinBalance(5000L);
            player.setActive(true);
            player = userRepository.save(player);

            WalletTransaction tx = new WalletTransaction();
            tx.setUserId(player.getId());
            tx.setType(TransactionType.ADMIN_ADJUSTMENT);
            tx.setAmount(5000L);
            tx.setBalanceBefore(0L);
            tx.setBalanceAfter(5000L);
            tx.setDescription("Initial demo virtual coins");
            walletTransactionRepository.save(tx);
            log.info("Seeded demo player user for {}", playerEmail);
        });
    }
}
