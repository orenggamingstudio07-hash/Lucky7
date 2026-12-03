package com.sevenupdown.util;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class SecureRandomDiceRoller implements DiceRoller {

    private final SecureRandom secureRandom = new SecureRandom();

    @Override
    public int rollDie() {
        return secureRandom.nextInt(6) + 1;
    }

    @Override
    public boolean supportsMarginProbability() {
        return true;
    }

    @Override
    public double nextProbabilityRoll() {
        return secureRandom.nextDouble();
    }

    @Override
    public int nextInt(int bound) {
        return secureRandom.nextInt(bound);
    }
}
