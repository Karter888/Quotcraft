import { useState } from 'react';
import { Container, Box, TextField, Button, Typography, Alert, Grid, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';


const CompanyCredentialsPage = () => {
  const [businessName, setBusinessName] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleNext = async () => {
    setError(''); // Clear any previous errors
    try {
      // Check if business exists
      const response = await axios.get(`http://localhost:3001/api/v1/businesses/check?businessName=${businessName}`);
      
      // If the request is successful, a business was found
      if (response.status === 200) {
        // Retrieve businessId from the successful response
        const businessId = response.data.businessId || response.data.business?.businessId;

        // Pass both businessName and businessId to the next page
        navigate('/login/user', { state: { businessName, businessId } });
      }
    } catch (err) {
      // If the business is not found, the API will return a 404 error
      if (err.response && err.response.status === 404) {
        // Business not found, so we need to offer to register it
        setError("Business not found. Please click 'Register a new one' below to create a company account.");
      } else {
        // Handle other possible errors, such as network issues
        setError("An error occurred. Please try again.");
      }
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Enter Your Company Name
        </Typography>
        <Box component="form" noValidate sx={{ mt: 1 }}>
          {error && <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{error}</Alert>}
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
            onClick={handleNext}
          >
            Next
          </Button>
          <Grid container>
            <Grid item>
              <Link href="/register/company" variant="body2">
                {"Don't have a company? Register a new one."}
              </Link>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Container>
  );
};

export default CompanyCredentialsPage;
