import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { RegisterPage } from '../pages/auth/RegisterPage';

const renderRegister = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('RegisterPage', () => {
  it('validates required fields and password minimum length', async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByPlaceholderText('Prasad Rangaraj'), 'A');
    await user.type(screen.getByPlaceholderText('prasad@company.com'), 'prasad@example.com');
    await user.type(screen.getByPlaceholderText('Minimum 6 characters'), '123');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(await screen.findByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
  });
});
