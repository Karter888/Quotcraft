import { useState } from 'react';
import { Container, Box, TextField, Button, Typography, Alert, Grid, Link } from '@mui/material'; 
import axios from 'axios';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const handleReset = async () => {
    try {
      await axios.post('http://localhost:3001/api/v1/auth/forgot-password', { email });
      setStatus('If a user with that email exists, a password reset link has been sent.');
      setError('');
    } catch {
      // We deliberately don't give a specific error for security reasons.
      setStatus('If a user with that email exists, a password reset link has been sent.');
      setError('');
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Forgot Password
        </Typography>
        <Box component="form" noValidate sx={{ mt: 1 }}>
          {status && <Alert severity="success" sx={{ width: '100%', mb: 2 }}>{status}</Alert>}
          {error && <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{error}</Alert>}
          <TextField
            margin="normal"
            required
            fullWidth
            label="Email Address"
            name="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button
            type="button"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            onClick={handleReset}
          >
            Reset Password
          </Button>
        </Box>
      </Box>
    </Container>
  );
};
export default ForgotPasswordPage;