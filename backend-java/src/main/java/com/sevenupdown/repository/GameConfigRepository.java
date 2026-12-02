package com.sevenupdown.repository;

import com.sevenupdown.entity.GameConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GameConfigRepository extends MongoRepository<GameConfig, Long> {
}
