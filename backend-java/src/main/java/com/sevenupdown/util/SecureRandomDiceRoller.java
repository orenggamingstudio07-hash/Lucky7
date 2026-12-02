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
}
