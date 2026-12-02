import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OptionCards } from './OptionCards';
import { StakeControls } from './StakeControls';
import { ResultModal } from './ResultModal';
import { GamePage } from '../pages/GamePage';
import { usePlayerStore } from '../store/usePlayerStore';
const sampleConfig = {
    minStake: 50,
    maxStake: 10000,
    stakeStep: 50,
    lowMultiplier: 2,
    sevenMultiplier: 3,
    highMultiplier: 2,
    gameEnabled: true,
    updatedAt: '2026-01-01T00:00:00Z',
    updatedBy: 'SYSTEM',
};
describe('OptionCards', () => {
    it('renders three options with dynamic win amounts and handles selection', () => {
        const onSelect = vi.fn();
        render(<OptionCards selectedOption="SEVEN" onSelect={onSelect} stake={500} config={sampleConfig} disabled={false}/>);
        expect(screen.getByText('2 TO 6')).toBeInTheDocument();
        expect(screen.getByText('7')).toBeInTheDocument();
        expect(screen.getByText('8 TO 12')).toBeInTheDocument();
        expect(screen.getByText('1,500 coins')).toBeInTheDocument();
        const lowRadio = screen.getByRole('radio', { name: /2 TO 6/i });
        fireEvent.click(lowRadio);
        expect(onSelect).toHaveBeenCalledWith('LOW');
    });
});
describe('StakeControls', () => {
    it('disables quick amounts above balance and updates stake on click', () => {
        const onChangeStake = vi.fn();
        render(<StakeControls stake={100} onChangeStake={onChangeStake} config={sampleConfig} balance={600} disabled={false}/>);
        expect(screen.getByRole('button', { name: '1000' })).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: '500' }));
        expect(onChangeStake).toHaveBeenCalledWith(500);
    });
});
describe('ResultModal', () => {
    it('renders WIN and LOSS modals properly', () => {
        const onClose = vi.fn();
        const winResult = {
            roundId: 'r1',
            diceOne: 4,
            diceTwo: 3,
            total: 7,
            selectedOption: 'SEVEN',
            stake: 500,
            multiplier: 3,
            payout: 1500,
            result: 'WIN',
            balanceBefore: 5000,
            balanceAfter: 6000,
            createdAt: '2026-01-01T00:00:00Z',
        };
        const { rerender } = render(<ResultModal result={winResult} onClose={onClose}/>);
        expect(screen.getByText('YOU WIN!')).toBeInTheDocument();
        expect(screen.getByText('+1,500 coins')).toBeInTheDocument();
        expect(screen.getByText('+1,000 coins')).toBeInTheDocument();
        const lossResult = {
            ...winResult,
            selectedOption: 'LOW',
            payout: 0,
            result: 'LOSS',
            balanceAfter: 4500,
        };
        rerender(<ResultModal result={lossResult} onClose={onClose}/>);
        expect(screen.getByText('TRY AGAIN')).toBeInTheDocument();
        expect(screen.getByText('-500 coins')).toBeInTheDocument();
    });
});
describe('GamePage roll button', () => {
    it('keeps ROLL DICE disabled until an option is selected', async () => {
        usePlayerStore.setState({
            accessToken: 'token',
            refreshToken: 'refresh',
            user: {
                id: 'u1',
                username: 'tester',
                email: 'tester@example.com',
                role: 'PLAYER',
                coinBalance: 5000,
                active: true,
                createdAt: '2026-01-01T00:00:00Z',
            },
        });
        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        qc.setQueryData(['gameConfig'], sampleConfig);
        qc.setQueryData(['recentRounds'], {
            content: [],
            page: 0,
            size: 5,
            totalElements: 0,
            totalPages: 0,
            last: true,
        });
        render(<QueryClientProvider client={qc}>
        <GamePage />
      </QueryClientProvider>);
        const rollBtn = await screen.findByRole('button', { name: /ROLL DICE/i });
        expect(rollBtn).toBeDisabled();
        fireEvent.click(screen.getByRole('radio', { name: /2 TO 6/i }));
        expect(rollBtn).toBeEnabled();
    });
});
