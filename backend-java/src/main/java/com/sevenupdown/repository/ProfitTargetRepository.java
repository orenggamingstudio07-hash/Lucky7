package com.sevenupdown.repository;

import com.sevenupdown.entity.ProfitTarget;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProfitTargetRepository extends MongoRepository<ProfitTarget, Long> {
}
