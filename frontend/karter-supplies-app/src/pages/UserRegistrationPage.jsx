import { useState } from 'react';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { Container, Box, TextField, Button, Typography, Alert, Grid, Link } from '@mui/material';
import axios from 'axios';

const UserRegistrationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { businessName, businessId } = location.state || {}; 

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [status, setStatus]       = useState('');
  const [error, setError]         = useState('');

  const handleRegister = async () => {
    if (!businessId) {
      setError('Business ID not found. Please register your business first.');
      return;
    }

    try {
       await axios.post('http://localhost:3001/api/v1/users/register', {
        firstName,
        lastName,
        email,
        password,
        businessId, 
        businessName,
        // ✅ now it passes correctly
      });
      
      setStatus('User registered successfully! Redirecting to login...');
      setError('');

      setTimeout(() => navigate('/login/user', { state: { businessName, businessId } }), 3000);

    } catch (err) {
      setError(err.response?.data?.msg || 'An error occurred during user registration.');
      setStatus('');
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Register User for {businessName}
        </Typography>

        <Box component="form" noValidate sx={{ mt: 1 }}>
          {error && <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{error}</Alert>}
          {status && <Alert severity="success" sx={{ width: '100%', mb: 2 }}>{status}</Alert>}

          <TextField
            margin="normal"
            required
            fullWidth
            label="First Name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            label="Last Name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="button"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            onClick={handleRegister}
          >
            Register
          </Button>

          <Grid container justifyContent="flex-end">
            <Grid item>
              {/* ✅ use RouterLink to preserve state */}
              <Link
                component={RouterLink}
                to="/login/user"
                state={{ businessName, businessId }}
                variant="body2"
              >
                Already have an account? Login
              </Link>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Container>
  );
};

export default UserRegistrationPage;
