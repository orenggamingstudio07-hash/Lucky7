package com.sevenupdown.repository;

import com.sevenupdown.entity.RefreshToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends MongoRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenHashAndRevokedFalse(String tokenHash);

    @Query("{ 'userId': ?0, 'revoked': false }")
    @Update("{ '$set': { 'revoked': true } }")
    void revokeAllByUserId(UUID userId);
}
