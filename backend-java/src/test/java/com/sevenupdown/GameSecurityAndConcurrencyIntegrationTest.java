package com.sevenupdown;

import com.sevenupdown.dto.RollRequest;
import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.User;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.Role;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.security.JwtService;
import com.sevenupdown.service.GameService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GameSecurityAndConcurrencyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private GameConfigRepository gameConfigRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private GameService gameService;

    private User player;
    private User admin;

    @BeforeEach
    void setup() {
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

        player = userRepository.findByEmailIgnoreCase("player-int@example.com").orElseGet(() -> {
            User u = new User();
            u.setUsername("player_int_" + UUID.randomUUID().toString().substring(0, 6));
            u.setEmail("player-int@example.com");
            u.setPasswordHash(passwordEncoder.encode("Password123!"));
            u.setRole(Role.PLAYER);
            u.setCoinBalance(500L);
            u.setActive(true);
            return userRepository.save(u);
        });
        player.setCoinBalance(500L);
        player = userRepository.save(player);

        admin = userRepository.findByEmailIgnoreCase("admin-int@example.com").orElseGet(() -> {
            User u = new User();
            u.setUsername("admin_int_" + UUID.randomUUID().toString().substring(0, 6));
            u.setEmail("admin-int@example.com");
            u.setPasswordHash(passwordEncoder.encode("Password123!"));
            u.setRole(Role.ADMIN);
            u.setCoinBalance(0L);
            u.setActive(true);
            return userRepository.save(u);
        });
    }

    @Test
    void unauthorizedAndRoleAccessChecks() throws Exception {
        String playerToken = jwtService.generateAccessToken(player);
        String adminToken = jwtService.generateAccessToken(admin);

        // Unauthenticated cannot access admin dashboard
        mockMvc.perform(get("/api/v1/admin/dashboard"))
            .andExpect(status().isUnauthorized());

        // Player cannot access admin endpoints
        mockMvc.perform(get("/api/v1/admin/dashboard")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + playerToken))
            .andExpect(status().isForbidden());

        // Admin cannot access player wallet endpoints
        mockMvc.perform(get("/api/v1/wallet")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
            .andExpect(status().isForbidden());

        // Admin can access admin dashboard
        mockMvc.perform(get("/api/v1/admin/dashboard")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
            .andExpect(status().isOk());
    }

    @Test
    void concurrentRollsCannotSpendSameBalanceTwice() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch startLatch = new CountDownLatch(1);
        List<Future<Boolean>> futures = new ArrayList<>();

        for (int i = 0; i < 2; i++) {
            final String key = "concurrent-" + UUID.randomUUID();
            futures.add(pool.submit(() -> {
                startLatch.await();
                try {
                    gameService.rollDice(player.getId(), new RollRequest(BetOption.LOW, 500L), key);
                    return true;
                } catch (Exception ex) {
                    return false;
                }
            }));
        }

        startLatch.countDown();
        int successes = 0;
        for (Future<Boolean> f : futures) {
            if (f.get(10, TimeUnit.SECONDS)) {
                successes++;
            }
        }
        pool.shutdown();

        assertThat(successes).isEqualTo(1);
        User reloaded = userRepository.findById(player.getId()).orElseThrow();
        assertThat(reloaded.getCoinBalance()).isGreaterThanOrEqualTo(0L);
    }
}
