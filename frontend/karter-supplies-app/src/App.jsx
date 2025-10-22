import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import CompanyCredentialsPage from './pages/CompanyCredentialsPage';
import UserCredentialsPage from './pages/UserCredentialsPage';
import Dashboard from './pages/Dashboard';
import CompanyRegistrationPage from './pages/CompanyRegistrationPage'; 
import UserRegistrationPage from './pages/UserRegistrationPage';    
import ForgotPasswordPage from './pages/ForgotPasswordPage';         
import InvoiceForm from './pages/InvoiceForm';
import QuotationForm from './pages/QuotationForm';
import TemplateEditor from './pages/TemplateEditor';

const App = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<CompanyCredentialsPage />} />
        <Route path="/login/user" element={<UserCredentialsPage />} />
        <Route path="/register/company" element={<CompanyRegistrationPage />} />
        <Route path="/register/user" element={<UserRegistrationPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/quotations/new" element={<QuotationForm />} />
        <Route path="/invoices/new"element={<InvoiceForm/>} />
        <Route path="/template/editor"element={<TemplateEditor/>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;