package com.sevenupdown.service;

import com.sevenupdown.dto.PageResponse;
import com.sevenupdown.dto.WalletResponse;
import com.sevenupdown.dto.WalletTransactionResponse;
import com.sevenupdown.entity.User;
import com.sevenupdown.entity.WalletTransaction;
import com.sevenupdown.exception.NotFoundException;
import com.sevenupdown.repository.UserRepository;
import com.sevenupdown.repository.WalletTransactionRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class WalletService {

    private final UserRepository userRepository;
    private final WalletTransactionRepository walletTransactionRepository;

    public WalletService(UserRepository userRepository, WalletTransactionRepository walletTransactionRepository) {
        this.userRepository = userRepository;
        this.walletTransactionRepository = walletTransactionRepository;
    }

    public WalletResponse getWallet(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Player account not found."));
        return new WalletResponse(user.getId(), user.getUsername(), user.getCoinBalance(), user.getUpdatedAt());
    }

    public PageResponse<WalletTransactionResponse> getTransactions(UUID userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return PageResponse.from(
            walletTransactionRepository
                .findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
                .map(WalletService::toResponse)
        );
    }

    public static WalletTransactionResponse toResponse(WalletTransaction tx) {
        return new WalletTransactionResponse(
            tx.getId(),
            tx.getGameRoundId(),
            tx.getType(),
            tx.getAmount(),
            tx.getBalanceBefore(),
            tx.getBalanceAfter(),
            tx.getDescription(),
            tx.getCreatedAt()
        );
    }
}
