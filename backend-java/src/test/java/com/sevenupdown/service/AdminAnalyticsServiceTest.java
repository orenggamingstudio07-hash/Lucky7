package com.sevenupdown.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sevenupdown.dto.AdminPlayerAnalyticsItem;
import com.sevenupdown.dto.PageResponse;
import com.sevenupdown.dto.UpdatePlayerLimitsRequest;
import com.sevenupdown.entity.User;
import com.sevenupdown.enums.Role;
import com.sevenupdown.exception.ForbiddenException;
import com.sevenupdown.repository.*;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAnalyticsServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private GameRoundRepository gameRoundRepository;
    @Mock
    private WalletTransactionRepository walletTransactionRepository;
    @Mock
    private AdminAuditLogRepository adminAuditLogRepository;
    @Mock
    private ProfitTargetRepository profitTargetRepository;
    @Mock
    private MongoTemplate mongoTemplate;

    private AdminAnalyticsService service;

    @BeforeEach
    void setUp() {
        service = new AdminAnalyticsService(
            userRepository,
            gameRoundRepository,
            walletTransactionRepository,
            adminAuditLogRepository,
            profitTargetRepository,
            mongoTemplate,
            new ObjectMapper()
        );
    }

    @Test
    void pureCalculations_computeWinRatePlayerPnlAndPlatformNetCorrectly() {
        assertThat(AdminAnalyticsService.computeWinRate(3, 8)).isEqualTo(37.5);
        assertThat(AdminAnalyticsService.computeWinRate(0, 0)).isEqualTo(0.0);
        assertThat(AdminAnalyticsService.computePlayerPnl(1200, 1000)).isEqualTo(200);
        assertThat(AdminAnalyticsService.computePlayerPnl(400, 1000)).isEqualTo(-600);
        assertThat(AdminAnalyticsService.computePlatformNet(1000, 1200)).isEqualTo(-200);
        assertThat(AdminAnalyticsService.computePlatformNet(1000, 400)).isEqualTo(600);
    }

    @Test
    void listPlayersAnalytics_aggregatesAndSortsByTotalWagered() {
        UUID p1Id = UUID.randomUUID();
        UUID p2Id = UUID.randomUUID();

        User p1 = new User();
        p1.setId(p1Id);
        p1.setUsername("alice");
        p1.setEmail("alice@test.local");
        p1.setRole(Role.PLAYER);
        p1.setCoinBalance(5000);
        p1.setCreatedAt(Instant.now());

        User p2 = new User();
        p2.setId(p2Id);
        p2.setUsername("bob");
        p2.setEmail("bob@test.local");
        p2.setRole(Role.PLAYER);
        p2.setCoinBalance(3000);
        p2.setCreatedAt(Instant.now());

        when(mongoTemplate.find(any(Query.class), eq(User.class))).thenReturn(List.of(p1, p2));

        Document d1 = new Document("_id", p1Id)
            .append("totalBets", 10L)
            .append("totalWagered", 2000L)
            .append("totalPayout", 1500L)
            .append("wins", 4L);
        Document d2 = new Document("_id", p2Id)
            .append("totalBets", 5L)
            .append("totalWagered", 6000L)
            .append("totalPayout", 7000L)
            .append("wins", 3L);

        AggregationResults<Document> aggRes = new AggregationResults<>(List.of(d1, d2), new Document());
        when(mongoTemplate.aggregate(any(Aggregation.class), eq(com.sevenupdown.entity.GameRound.class), eq(Document.class)))
            .thenReturn(aggRes);

        PageResponse<AdminPlayerAnalyticsItem> page = service.listPlayersAnalytics(
            null, null, null, null, null, null, "totalWagered", "desc", 0, 20
        );

        assertThat(page.content()).hasSize(2);
        assertThat(page.content().get(0).username()).isEqualTo("bob");
        assertThat(page.content().get(0).playerPnl()).isEqualTo(1000L);
        assertThat(page.content().get(0).platformNet()).isEqualTo(-1000L);
        assertThat(page.content().get(0).winRate()).isEqualTo(60.0);
        assertThat(page.content().get(1).username()).isEqualTo("alice");
        assertThat(page.content().get(1).playerPnl()).isEqualTo(-500L);
    }

    @Test
    void updatePlayerLimits_blocksSupportRoleFromModifyingLimits() {
        UUID playerId = UUID.randomUUID();
        User player = new User();
        player.setId(playerId);
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));

        UpdatePlayerLimitsRequest req = new UpdatePlayerLimitsRequest(1000L, null, null, null, "Note", null);
        assertThatThrownBy(() -> service.updatePlayerLimits(
            UUID.randomUUID(), "support1", Role.SUPPORT, playerId, req, "127.0.0.1"
        )).isInstanceOf(ForbiddenException.class);
    }
}
