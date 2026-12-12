import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';

const renderLogin = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('LoginPage', () => {
  it('renders login form, password toggle, and demo credentials', async () => {
    const user = userEvent.setup();
    renderLogin();

    expect(screen.getByText(/Sign in to your account/i)).toBeInTheDocument();
    const passwordInput = screen.getByPlaceholderText('••••••••');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /Show password/i });
    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');

    const ownerDemoBtn = screen.getByRole('button', { name: /Sanjay \(Owner\)/i });
    await user.click(ownerDemoBtn);
    expect(screen.getByPlaceholderText('you@company.com')).toHaveValue('sanjay@cloudops.dev');
  });

  it('shows validation errors on empty form submission', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(await screen.findByText(/Valid email address is required/i)).toBeInTheDocument();
  });
});
