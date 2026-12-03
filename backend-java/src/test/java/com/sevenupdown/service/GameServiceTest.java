package com.sevenupdown.service;

import com.sevenupdown.dto.RollRequest;
import com.sevenupdown.dto.RollResponse;
import com.sevenupdown.entity.GameConfig;
import com.sevenupdown.entity.GameRound;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.Role;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.exception.BadRequestException;
import com.sevenupdown.repository.GameConfigRepository;
import com.sevenupdown.repository.GameRoundRepository;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import com.sevenupdown.util.DiceRoller;
import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GameServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private GameConfigRepository gameConfigRepository;
    @Mock
    private GameRoundRepository gameRoundRepository;
    @Mock
    private WalletTransactionRepository walletTransactionRepository;
    @Mock
    private DiceRoller diceRoller;

    private GameService gameService;
    private UUID playerId;
    private User player;
    private GameConfig config;

    @BeforeEach
    void setUp() {
        gameService = new GameService(
            userRepository,
            gameConfigRepository,
            gameRoundRepository,
            walletTransactionRepository,
            diceRoller
        );
        playerId = UUID.randomUUID();
        player = new User();
        player.setId(playerId);
        player.setUsername("tester");
        player.setEmail("tester@example.com");
        player.setRole(Role.PLAYER);
        player.setCoinBalance(5000L);
        player.setActive(true);

        config = new GameConfig();
        config.setId(GameConfig.DEFAULT_CONFIG_ID);
        config.setMinStake(50L);
        config.setMaxStake(10000L);
        config.setStakeStep(50L);
        config.setLowMultiplier(2);
        config.setSevenMultiplier(3);
        config.setHighMultiplier(2);
        config.setGameEnabled(true);
        config.setUpdatedAt(Instant.now());
        config.setUpdatedBy("SYSTEM");
    }

    private void stubSuccessfulRollSetup(int d1, int d2) {
        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)).thenReturn(Optional.of(config));
        when(diceRoller.rollDie()).thenReturn(d1, d2);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(gameRoundRepository.save(any(GameRound.class))).thenAnswer(inv -> {
            GameRound r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            r.setCreatedAt(Instant.now());
            return r;
        });
        when(walletTransactionRepository.save(any(WalletTransaction.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @ParameterizedTest
    @ValueSource(ints = {2, 3, 4, 5, 6})
    void lowWinsOnTotals2Through6(int total) {
        assertThat(GameService.isWin(BetOption.LOW, total)).isTrue();
        assertThat(GameService.isWin(BetOption.SEVEN, total)).isFalse();
        assertThat(GameService.isWin(BetOption.HIGH, total)).isFalse();
    }

    @Test
    void sevenWinsOnlyOnTotal7() {
        assertThat(GameService.isWin(BetOption.SEVEN, 7)).isTrue();
        assertThat(GameService.isWin(BetOption.LOW, 7)).isFalse();
        assertThat(GameService.isWin(BetOption.HIGH, 7)).isFalse();
    }

    @ParameterizedTest
    @ValueSource(ints = {8, 9, 10, 11, 12})
    void highWinsOnTotals8Through12(int total) {
        assertThat(GameService.isWin(BetOption.HIGH, total)).isTrue();
        assertThat(GameService.isWin(BetOption.LOW, total)).isFalse();
        assertThat(GameService.isWin(BetOption.SEVEN, total)).isFalse();
    }

    @Test
    void lowWinPayoutCalculation() {
        stubSuccessfulRollSetup(2, 3); // total = 5
        RollResponse res = gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 500L), "key-1");

        assertThat(res.result()).isEqualTo(RoundResult.WIN);
        assertThat(res.total()).isEqualTo(5);
        assertThat(res.multiplier()).isEqualTo(2);
        assertThat(res.payout()).isEqualTo(1000L);
        assertThat(res.balanceBefore()).isEqualTo(5000L);
        assertThat(res.balanceAfter()).isEqualTo(5500L);
        verify(walletTransactionRepository, times(2)).save(any(WalletTransaction.class));
    }

    @Test
    void sevenWinPayoutCalculation() {
        stubSuccessfulRollSetup(4, 3); // total = 7
        RollResponse res = gameService.rollDice(playerId, new RollRequest(BetOption.SEVEN, 500L), "key-2");

        assertThat(res.result()).isEqualTo(RoundResult.WIN);
        assertThat(res.total()).isEqualTo(7);
        assertThat(res.multiplier()).isEqualTo(3);
        assertThat(res.payout()).isEqualTo(1500L);
        assertThat(res.balanceBefore()).isEqualTo(5000L);
        assertThat(res.balanceAfter()).isEqualTo(6000L);
        verify(walletTransactionRepository, times(2)).save(any(WalletTransaction.class));
    }

    @Test
    void lossDeductsStakeAndPaysZero() {
        stubSuccessfulRollSetup(3, 4); // total = 7, bet HIGH
        RollResponse res = gameService.rollDice(playerId, new RollRequest(BetOption.HIGH, 500L), "key-3");

        assertThat(res.result()).isEqualTo(RoundResult.LOSS);
        assertThat(res.payout()).isEqualTo(0L);
        assertThat(res.balanceBefore()).isEqualTo(5000L);
        assertThat(res.balanceAfter()).isEqualTo(4500L);
        verify(walletTransactionRepository, times(1)).save(any(WalletTransaction.class));
    }

    @Test
    void throwsOnInsufficientBalance() {
        player.setCoinBalance(200L);
        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)).thenReturn(Optional.of(config));

        assertThatThrownBy(() -> gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 500L), "key-4"))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("Insufficient");
    }

    @Test
    void throwsOnInvalidStake() {
        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)).thenReturn(Optional.of(config));

        assertThatThrownBy(() -> gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 25L), "key-5"))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("Minimum stake");

        assertThatThrownBy(() -> gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 125L), "key-6"))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("multiple of");
    }

    @Test
    void throwsWhenGameDisabled() {
        config.setGameEnabled(false);
        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)).thenReturn(Optional.of(config));

        assertThatThrownBy(() -> gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 100L), "key-7"))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("paused");
    }

    @Test
    void duplicateIdempotencyKeyReturnsExistingRoundWithoutDeductingAgain() {
        GameRound existing = new GameRound();
        existing.setId(UUID.randomUUID());
        existing.setPlayerId(playerId);
        existing.setSelectedOption(BetOption.SEVEN);
        existing.setStake(500L);
        existing.setDiceOne(4);
        existing.setDiceTwo(3);
        existing.setTotal(7);
        existing.setMultiplier(3);
        existing.setPayout(1500L);
        existing.setResult(RoundResult.WIN);
        existing.setBalanceBefore(5000L);
        existing.setBalanceAfter(6000L);
        existing.setCreatedAt(Instant.now());
        existing.setIdempotencyKey("dup-key");

        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(playerId, "dup-key"))
            .thenReturn(Optional.of(existing));

        RollResponse res = gameService.rollDice(playerId, new RollRequest(BetOption.SEVEN, 500L), "dup-key");

        assertThat(res.roundId()).isEqualTo(existing.getId());
        assertThat(res.balanceAfter()).isEqualTo(6000L);
        verify(userRepository, never()).findById(any());
        verify(gameRoundRepository, never()).save(any());
    }

    @Test
    void calculateMarginAndMultipliersMatchesFairDiceProbabilities() {
        BigDecimal[] result = AdminService.calculateMarginAndMultipliers(new BigDecimal("15.00"));
        assertThat(result[0]).isEqualByComparingTo("85.00"); // RTP
        assertThat(result[1]).isEqualByComparingTo("2.04");  // LOW (15/36)
        assertThat(result[2]).isEqualByComparingTo("5.10");  // SEVEN (6/36)
        assertThat(result[3]).isEqualByComparingTo("2.04");  // HIGH (15/36)
    }

    @Test
    void marginProbabilityControlsWinAndLossWithoutChangingMultiplier() {
        config.setPlatformMarginPercent(new BigDecimal("50.00"));
        config.setRtpPercent(new BigDecimal("50.00"));
        config.setLowMultiplier(2.0);
        // 50% RTP / 2.0x = 25% win probability (0.25)
        when(gameRoundRepository.findByPlayerIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findById(playerId)).thenReturn(Optional.of(player));
        when(gameConfigRepository.findById(GameConfig.DEFAULT_CONFIG_ID)).thenReturn(Optional.of(config));
        when(diceRoller.supportsMarginProbability()).thenReturn(true);
        when(diceRoller.nextProbabilityRoll()).thenReturn(0.24, 0.26);
        when(diceRoller.nextInt(anyInt())).thenReturn(0);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(gameRoundRepository.save(any(GameRound.class))).thenAnswer(inv -> {
            GameRound r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            r.setCreatedAt(Instant.now());
            return r;
        });

        RollResponse winRes = gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 100L), "prob-win");
        assertThat(winRes.result()).isEqualTo(RoundResult.WIN);
        assertThat(winRes.multiplier()).isEqualTo(2.0);
        assertThat(winRes.payout()).isEqualTo(200L);
        assertThat(winRes.total()).isBetween(2, 6);

        RollResponse lossRes = gameService.rollDice(playerId, new RollRequest(BetOption.LOW, 100L), "prob-loss");
        assertThat(lossRes.result()).isEqualTo(RoundResult.LOSS);
        assertThat(lossRes.multiplier()).isEqualTo(2.0);
        assertThat(lossRes.payout()).isEqualTo(0L);
        assertThat(lossRes.total()).isGreaterThanOrEqualTo(7);
    }
}
