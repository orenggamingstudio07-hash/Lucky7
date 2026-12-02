package com.sevenupdown.controller;

import com.sevenupdown.dto.*;
import com.sevenupdown.security.UserPrincipal;
import com.sevenupdown.service.GameService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/game")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/config")
    public ResponseEntity<GameConfigResponse> getConfig() {
        return ResponseEntity.ok(gameService.getConfig());
    }

    @PostMapping("/roll")
    @PreAuthorize("hasRole('PLAYER')")
    public ResponseEntity<RollResponse> roll(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestHeader("X-Idempotency-Key") String idempotencyKey,
        @Valid @RequestBody RollRequest request
    ) {
        return ResponseEntity.ok(gameService.rollDice(principal.getId(), request, idempotencyKey));
    }

    @GetMapping("/history")
    @PreAuthorize("hasRole('PLAYER')")
    public ResponseEntity<PageResponse<GameRoundResponse>> history(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(gameService.getPlayerHistory(principal.getId(), page, size));
    }
}
