package com.sevenupdown.controller;

import com.sevenupdown.dto.*;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.security.UserPrincipal;
import com.sevenupdown.service.AdminAnalyticsService;
import com.sevenupdown.service.AdminService;
import com.sevenupdown.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AuthService authService;
    private final AdminService adminService;
    private final AdminAnalyticsService adminAnalyticsService;

    public AdminController(
        AuthService authService,
        AdminService adminService,
        AdminAnalyticsService adminAnalyticsService
    ) {
        this.authService = authService;
        this.adminService = adminService;
        this.adminAnalyticsService = adminAnalyticsService;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.loginAdmin(request));
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<AdminDashboardResponse> dashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/game-config")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<GameConfigResponse> getGameConfig() {
        return ResponseEntity.ok(adminService.getGameConfig());
    }

    @PutMapping("/game-config")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<GameConfigResponse> updateGameConfig(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UpdateGameConfigRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminService.updateGameConfig(
            principal.getId(),
            principal.getUsername(),
            request,
            extractClientIp(httpRequest)
        ));
    }

    @GetMapping("/platform-margin")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PlatformMarginResponse> getPlatformMargin() {
        return ResponseEntity.ok(adminService.getPlatformMargin());
    }

    @PutMapping("/platform-margin")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<PlatformMarginResponse> updatePlatformMargin(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody PlatformMarginRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminService.updatePlatformMargin(
            principal.getId(),
            principal.getUsername(),
            request,
            extractClientIp(httpRequest)
        ));
    }

    @GetMapping("/players")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT')")
    public ResponseEntity<PageResponse<AdminPlayerSummaryResponse>> listPlayers(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) Boolean highWager,
        @RequestParam(required = false) Boolean highWinRate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(defaultValue = "createdAt") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminAnalyticsService.listPlayersFiltered(
            search, status, highWager, highWinRate, from, to, sortBy, sortDir, page, size
        ));
    }

    @GetMapping("/players/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT')")
    public ResponseEntity<AdminPlayerDetailResponse> getPlayerDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.getPlayerDetail(id));
    }

    @GetMapping("/players/{playerId}/overview")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT')")
    public ResponseEntity<AdminPlayerOverviewResponse> getPlayerOverview(@PathVariable UUID playerId) {
        return ResponseEntity.ok(adminAnalyticsService.getPlayerOverview(playerId));
    }

    @GetMapping("/players/{playerId}/bets")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT')")
    public ResponseEntity<PageResponse<AdminBetResponse>> getPlayerBets(
        @PathVariable UUID playerId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(required = false) RoundResult result,
        @RequestParam(required = false) BetOption option,
        @RequestParam(required = false) Long minStake,
        @RequestParam(required = false) Long maxStake,
        @RequestParam(required = false) String roundId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminAnalyticsService.getPlayerBets(
            playerId, from, to, result, option, minStake, maxStake, roundId, page, size
        ));
    }

    @GetMapping("/players/{playerId}/wallet")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST', 'SUPPORT')")
    public ResponseEntity<PageResponse<AdminTransactionResponse>> getPlayerWallet(
        @PathVariable UUID playerId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminAnalyticsService.getPlayerWallet(playerId, page, size));
    }

    @PatchMapping("/players/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<AdminPlayerSummaryResponse> updatePlayerStatus(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody UpdatePlayerStatusRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminService.updatePlayerStatus(
            principal.getId(),
            id,
            request,
            extractClientIp(httpRequest)
        ));
    }

    @PatchMapping("/players/{playerId}/limits")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SUPPORT')")
    public ResponseEntity<AdminPlayerOverviewResponse> updatePlayerLimits(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID playerId,
        @Valid @RequestBody UpdatePlayerLimitsRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminAnalyticsService.updatePlayerLimits(
            principal.getId(),
            principal.getUsername(),
            principal.getRole(),
            playerId,
            request,
            extractClientIp(httpRequest)
        ));
    }

    @PostMapping({"/players/{id}/balance-adjustment", "/players/{id}/wallet-adjustment"})
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<WalletResponse> adjustBalance(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable UUID id,
        @Valid @RequestBody BalanceAdjustmentRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminService.adjustPlayerBalance(
            principal.getId(),
            principal.getUsername(),
            id,
            request,
            extractClientIp(httpRequest)
        ));
    }

    @GetMapping("/bets")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PageResponse<AdminBetResponse>> listBets(
        @RequestParam(required = false) String player,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(required = false) BetOption option,
        @RequestParam(required = false) RoundResult result,
        @RequestParam(required = false) Long minStake,
        @RequestParam(required = false) Long maxStake,
        @RequestParam(required = false) Integer diceTotal,
        @RequestParam(required = false) Long minPayout,
        @RequestParam(required = false) String roundId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminAnalyticsService.listBets(
            player, from, to, option, result, minStake, maxStake, diceTotal, minPayout, roundId, page, size
        ));
    }

    @GetMapping("/bets/{roundId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<AdminBetResponse> getBetDetail(@PathVariable String roundId) {
        return ResponseEntity.ok(adminAnalyticsService.getBetDetail(roundId));
    }

    @GetMapping("/reports/overview")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<AdminReportsOverviewResponse> getReportsOverview() {
        return ResponseEntity.ok(adminAnalyticsService.getReportsOverview());
    }

    @GetMapping("/reports/player-analytics")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PageResponse<AdminPlayerSummaryResponse>> getPlayerAnalytics(
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "totalWagered") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminAnalyticsService.listPlayersFiltered(
            search, null, null, null, null, null, sortBy, sortDir, page, size
        ));
    }

    @GetMapping(value = "/reports/export/bets", produces = "text/csv")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<String> exportBetsCsv(
        @RequestParam(required = false) String player,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(required = false) BetOption option,
        @RequestParam(required = false) RoundResult result
    ) {
        String csv = adminAnalyticsService.exportBetsCsv(player, from, to, option, result);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bets-export.csv\"")
            .contentType(MediaType.parseMediaType("text/csv"))
            .body(csv);
    }

    @GetMapping(value = "/reports/export/players", produces = "text/csv")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<String> exportPlayersCsv(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) Boolean highWager,
        @RequestParam(required = false) Boolean highWinRate
    ) {
        String csv = adminAnalyticsService.exportPlayersCsv(search, status, highWager, highWinRate);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"players-export.csv\"")
            .contentType(MediaType.parseMediaType("text/csv"))
            .body(csv);
    }

    @GetMapping("/profit-target")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<ProfitTargetResponse> getProfitTarget() {
        return ResponseEntity.ok(adminAnalyticsService.getProfitTarget());
    }

    @PutMapping("/profit-target")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<ProfitTargetResponse> updateProfitTarget(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UpdateProfitTargetRequest request,
        HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminAnalyticsService.updateProfitTarget(
            principal.getId(),
            principal.getUsername(),
            request,
            extractClientIp(httpRequest)
        ));
    }

    @GetMapping("/rounds")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PageResponse<AdminRoundResponse>> listRounds(
        @RequestParam(required = false) String username,
        @RequestParam(required = false) BetOption option,
        @RequestParam(required = false) RoundResult result,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listRounds(username, option, result, from, to, page, size));
    }

    @GetMapping("/transactions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PageResponse<AdminTransactionResponse>> listTransactions(
        @RequestParam(required = false) String username,
        @RequestParam(required = false) TransactionType type,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listTransactions(username, type, from, to, page, size));
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'ANALYST')")
    public ResponseEntity<PageResponse<AdminAuditLogResponse>> listAuditLogs(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listAuditLogs(page, size));
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
