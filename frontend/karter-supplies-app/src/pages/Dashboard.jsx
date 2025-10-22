import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import axios from 'axios';


const Dashboard = () => {
  const [quotations, setQuotations] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuotations = async () => {
      try {
        const token = localStorage.getItem('token');
        const userString = localStorage.getItem('user');
        if (!token || !userString) {
          // not authenticated — redirect to company login
          return navigate('/login/company');
        }
        const user = JSON.parse(userString);
        if (!user?.businessId) return;

        const response = await axios.get(`http://localhost:3001/api/v1/quotations/business/${user.businessId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // backend returns { quotations }
        setQuotations(response.data?.quotations || response.data || []);
      } catch (error) {
        console.error('Failed to fetch quotations:', error);
      }
    };
    fetchQuotations();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login/company');
  };

  return(
    <Container component="main" maxWidth="md">
      <Box sx={{ my: 4}}> 
        <Button variant="contained" color="error" onClick={handleLogout}>
            Logout
          </Button>
         </Box>
      <Box sx={{ my: 6 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Employee Dashboard
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <Button variant="contained" onClick={() => navigate('/quotations/new')}>
            Create New Quotation
          </Button>
          <Button variant="outlined" onClick={() => navigate('/invoices/new')}>
            Create New Invoice
          </Button>
          <Button variant="outlined" onClick={() => navigate('/template/editor')}>
            Edit Template
          </Button>
           
        </Box>

        <Typography variant="h5" component="h2" gutterBottom>
          Recent Quotations
        </Typography>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Quotation #</TableCell>
                <TableCell>Receiver Company</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Date Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {quotations.map((q) => (
                <TableRow key={q.id}>
                  <TableCell>{q.id}</TableCell>
                  <TableCell>{q.receiver_company ?? q.receiverCompany ?? ''}</TableCell>
                  <TableCell>{q.status}</TableCell>
                  <TableCell>{q.date_created ? new Date(q.date_created).toLocaleDateString() : (q.dateCreated ? new Date(q.dateCreated).toLocaleDateString() : '')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Container>
  );
};

export default Dashboard;