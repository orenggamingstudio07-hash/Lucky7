package com.sevenupdown.config;

import com.sevenupdown.entity.DailyBetCounter;
import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.GameRound;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.GameRoundRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository userRepository;
    private final GameConfigRepository gameConfigRepository;
    private final GameRoundRepository gameRoundRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final MongoTemplate mongoTemplate;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final String adminEmail;
    private final String adminPassword;
    private final String playerEmail;
    private final String playerPhone;
    private final String playerPassword;

    public DemoDataSeeder(
        UserRepository userRepository,
        GameConfigRepository gameConfigRepository,
        GameRoundRepository gameRoundRepository,
        WalletTransactionRepository walletTransactionRepository,
        MongoTemplate mongoTemplate,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.enabled:false}") boolean seedEnabled,
        @Value("${app.seed.admin-email:}") String adminEmail,
        @Value("${app.seed.admin-password:}") String adminPassword,
        @Value("${app.seed.player-email:}") String playerEmail,
        @Value("${app.seed.player-phone:}") String playerPhone,
        @Value("${app.seed.player-password:}") String playerPassword
    ) {
        this.userRepository = userRepository;
        this.gameConfigRepository = gameConfigRepository;
        this.gameRoundRepository = gameRoundRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.mongoTemplate = mongoTemplate;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
        this.adminEmail = adminEmail != null ? adminEmail.trim() : "";
        this.adminPassword = adminPassword != null ? adminPassword : "";
        this.playerEmail = playerEmail != null ? playerEmail.trim() : "";
        this.playerPhone = playerPhone != null ? playerPhone.trim() : "";
        this.playerPassword = playerPassword != null ? playerPassword : "";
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

        backfillMissingBetIds();

        if (!seedEnabled) {
            return;
        }

        if (!adminEmail.isBlank() && !adminPassword.isBlank() && !userRepository.existsByEmailIgnoreCase(adminEmail)) {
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

        if (playerEmail.isBlank() || playerPassword.isBlank()) {
            return;
        }

        userRepository.findByEmailIgnoreCase(playerEmail).ifPresentOrElse(existingPlayer -> {
            boolean updated = false;
            if (!playerPhone.isBlank() && !playerPhone.equals(existingPlayer.getPhoneNumber())) {
                existingPlayer.setPhoneNumber(playerPhone);
                updated = true;
            }
            if (!passwordEncoder.matches(playerPassword, existingPlayer.getPasswordHash())) {
                existingPlayer.setPasswordHash(passwordEncoder.encode(playerPassword));
                updated = true;
            }
            if (updated) {
                userRepository.save(existingPlayer);
                log.info("Updated demo player credentials");
            }
        }, () -> {
            User player = new User();
            player.setUsername("lucky_player");
            player.setEmail(playerEmail.toLowerCase());
            if (!playerPhone.isBlank()) {
                player.setPhoneNumber(playerPhone);
            }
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

    private void backfillMissingBetIds() {
        List<GameRound> allRounds = gameRoundRepository.findAll(Sort.by(Sort.Direction.ASC, "createdAt"));
        if (allRounds.isEmpty()) return;

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyyMMdd");
        Map<String, Long> maxSeqByDate = new HashMap<>();
        for (GameRound r : allRounds) {
            if (r.getBetId() != null && r.getBetId().matches("^lucky-\\d{8}-\\d+$")) {
                String[] parts = r.getBetId().split("-");
                try {
                    long seq = Long.parseLong(parts[2]);
                    maxSeqByDate.merge(parts[1], seq, Math::max);
                } catch (NumberFormatException ignored) {
                    // Ignore malformed legacy ID
                }
            }
        }

        int updatedCount = 0;
        for (GameRound r : allRounds) {
            if (r.getBetId() == null || !r.getBetId().matches("^lucky-\\d{8}-\\d+$")) {
                String datePart = r.getCreatedAt().atZone(ZoneOffset.UTC).format(fmt);
                long nextSeq = maxSeqByDate.getOrDefault(datePart, 0L) + 1L;
                maxSeqByDate.put(datePart, nextSeq);
                r.setBetId("lucky-" + datePart + "-" + nextSeq);
                gameRoundRepository.save(r);
                updatedCount++;
            }
        }

        if (updatedCount > 0) {
            for (Map.Entry<String, Long> entry : maxSeqByDate.entrySet()) {
                mongoTemplate.upsert(
                    Query.query(Criteria.where("_id").is("lucky-" + entry.getKey())),
                    new Update().max("seq", entry.getValue()),
                    DailyBetCounter.class
                );
            }
            log.info("Backfilled lucky-YYYYMMDD-<count> betId for {} existing rounds", updatedCount);
        }
    }
}
