import { useState } from 'react';
import { Container, Box, TextField, Button, Typography, Alert, Grid, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const CompanyRegistrationPage = () => {
  const [businessName, setBusinessName] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  
  
  const handleRegister = async () => {
    try {
      // Send registration request and capture the response
      const response = await axios.post('http://localhost:3001/api/v1/businesses/register', { businessName });
      
      // Get the businessId from the response data
      const businessId = response.data.businessId || response.data.business?.businessId;


      setStatus('Company registered successfully! Redirecting to user registration...');
      setError('');
      
      // Pass the businessName and businessId to the next page
      setTimeout(() => navigate('/register/user', { state: { businessName, businessId } }), 3000); 
    } catch (err) {
      setError(err.response?.data?.msg || 'An error occurred during registration.');
      setStatus('');
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Register Your Company
        </Typography>
        <Box component="form" noValidate sx={{ mt: 1 }}>
          {error && <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{error}</Alert>}
          {status && <Alert severity="success" sx={{ width: '100%', mb: 2 }}>{status}</Alert>}
          <TextField
            margin="normal"
            required
            fullWidth
            label="Company Name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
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
        </Box>
      </Box>
    </Container>
  );
};

export default CompanyRegistrationPage;
