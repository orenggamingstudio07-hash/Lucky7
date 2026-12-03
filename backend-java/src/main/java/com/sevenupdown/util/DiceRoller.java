package com.sevenupdown.util;

public interface DiceRoller {
    int rollDie();

    default boolean supportsMarginProbability() {
        return false;
    }

    default double nextProbabilityRoll() {
        return 0.0;
    }

    default int nextInt(int bound) {
        return 0;
    }
}
