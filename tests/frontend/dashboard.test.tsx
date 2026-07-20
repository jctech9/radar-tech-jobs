import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../../src/App';

describe('dashboard em demonstração', () => {
  it('identifica os dados fictícios e exibe indicadores principais', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /radar tech jobs/i })).toBeInTheDocument();
    expect(screen.getByText(/modo demonstração · dados fictícios/i)).toBeInTheDocument();
    expect(screen.getByText('Vagas ativas')).toBeInTheDocument();
    expect(screen.getByText(/não representam todo o mercado/i)).toBeInTheDocument();
  });
});
