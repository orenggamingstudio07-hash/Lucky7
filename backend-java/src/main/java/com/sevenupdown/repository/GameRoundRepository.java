package com.sevenupdown.repository;

import com.sevenupdown.entity.GameRound;
import com.sevenupdown.enums.BetOption;
import com.sevenupdown.enums.RoundResult;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.Aggregation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GameRoundRepository extends MongoRepository<GameRound, UUID> {

    Optional<GameRound> findByPlayerIdAndIdempotencyKey(UUID playerId, String idempotencyKey);

    Optional<GameRound> findByBetId(String betId);

    @Aggregation(pipeline = {
        "{ '$match': { 'playerId': ?0, 'createdAt': { '$gte': ?1 } } }",
        "{ '$group': { '_id': null, 'total': { '$sum': '$stake' } } }"
    })
    Long sumStakeByPlayerIdSince(UUID playerId, Instant since);

    Page<GameRound> findByPlayerIdOrderByCreatedAtDesc(UUID playerId, Pageable pageable);

    long countByPlayerId(UUID playerId);

    long countByCreatedAtAfter(Instant since);

    @Aggregation(pipeline = {
        "{ '$match': { 'createdAt': { '$gte': ?0 } } }",
        "{ '$group': { '_id': null, 'total': { '$sum': '$stake' } } }"
    })
    Long sumStakeSince(Instant since);

    @Aggregation(pipeline = {
        "{ '$match': { 'createdAt': { '$gte': ?0 } } }",
        "{ '$group': { '_id': null, 'total': { '$sum': '$payout' } } }"
    })
    Long sumPayoutSince(Instant since);

    long countByResult(RoundResult result);

    long countBySelectedOption(BetOption option);

    List<GameRound> findByCreatedAtGreaterThanEqualOrderByCreatedAtAsc(Instant since);
}
