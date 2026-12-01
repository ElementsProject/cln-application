import { screen } from '@testing-library/react';
import { Units } from '../../../utilities/constants';
import { mockAppStore } from '../../../utilities/test-utilities/mockData';
import { renderWithProviders } from '../../../utilities/test-utilities/mockStore';
import BTCTransactionsList from './BTCTransactionsList';

describe('BTCTransactionsList component ', () => {
  it('should be in the document', async () => {
    await renderWithProviders(<BTCTransactionsList />, { preloadedState: mockAppStore, initialRoute: ['/cln'] });
    expect(screen.getByTestId('btc-transactions-list')).toBeInTheDocument();
  });

  it('should show withdraw amounts with eight decimals when the display unit is BTC', async () => {
    const btcUnitStore = { ...mockAppStore, root: { ...mockAppStore.root, appConfig: { ...mockAppStore.root.appConfig, uiConfig: { ...mockAppStore.root.appConfig.uiConfig, unit: Units.BTC } } } };
    await renderWithProviders(<BTCTransactionsList />, { preloadedState: btcUnitStore, initialRoute: ['/cln'] });
    const amounts = screen.getAllByTestId('withdraw-amount');
    expect(amounts.length).toBeGreaterThan(0);
    amounts.forEach(amount => expect(amount.textContent).toMatch(/^-\d+\.\d{8}$/));
  });
});
