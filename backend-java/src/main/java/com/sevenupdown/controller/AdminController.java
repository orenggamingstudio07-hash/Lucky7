package com.sevenupdown.controller;

import com.sevenupdown.dto.*;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import com.sevenupdown.enums.TransactionType;
import com.sevenupdown.security.UserPrincipal;
import com.sevenupdown.service.AdminService;
import com.sevenupdown.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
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

    public AdminController(AuthService authService, AdminService adminService) {
        this.authService = authService;
        this.adminService = adminService;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.loginAdmin(request));
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminDashboardResponse> dashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/game-config")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<GameConfigResponse> getGameConfig() {
        return ResponseEntity.ok(adminService.getGameConfig());
    }

    @PutMapping("/game-config")
    @PreAuthorize("hasRole('ADMIN')")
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

    @GetMapping("/players")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<AdminPlayerSummaryResponse>> listPlayers(
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listPlayers(search, page, size));
    }

    @GetMapping("/players/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminPlayerDetailResponse> getPlayerDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.getPlayerDetail(id));
    }

    @PatchMapping("/players/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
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

    @PostMapping("/players/{id}/balance-adjustment")
    @PreAuthorize("hasRole('ADMIN')")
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

    @GetMapping("/rounds")
    @PreAuthorize("hasRole('ADMIN')")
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
    @PreAuthorize("hasRole('ADMIN')")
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
    @PreAuthorize("hasRole('ADMIN')")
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
