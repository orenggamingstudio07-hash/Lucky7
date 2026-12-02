package com.sevenupdown.repository;

import com.sevenupdown.entity.User;
import com.sevenupdown.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.Aggregation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends MongoRepository<User, UUID> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByPhoneNumber(String phoneNumber);

    Optional<User> findByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByPhoneNumber(String phoneNumber);

    boolean existsByUsernameIgnoreCase(String username);

    long countByRole(Role role);

    long countByRoleAndActiveTrue(Role role);

    @Aggregation(pipeline = {
        "{ '$match': { 'role': ?0 } }",
        "{ '$group': { '_id': null, 'total': { '$sum': '$coinBalance' } } }"
    })
    Long sumCoinBalanceByRole(Role role);

    Page<User> findByRole(Role role, Pageable pageable);

    @Query("{ 'role': ?0, '$or': [ { 'username': { '$regex': ?1, '$options': 'i' } }, { 'email': { '$regex': ?1, '$options': 'i' } } ] }")
    Page<User> searchPlayersByRegex(Role role, String searchRegex, Pageable pageable);
}
