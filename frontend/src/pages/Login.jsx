import { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Login.css';

const Login = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);

  const { login, setUserFromToken } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/auth/config');
        const data = await res.json();
        setGoogleEnabled(data.googleOAuth);
      } catch {
        setGoogleEnabled(false);
      }
    };

    fetchConfig();
  }, []);

  useEffect(() => {
    // If Google OAuth redirects back with a token, use it to sign in
    const params = new URLSearchParams(location.search);
    const token = params.get('token');

    if (token) {
      setIsSubmitting(true);
      setError('');
      setUserFromToken(token)
        .then(() => {
          navigate('/dashboard');
        })
        .catch(() => {
          setError('OAuth login failed. Please try again.');
        })
        .finally(() => {
          setIsSubmitting(false);
          // clean up query string
          navigate({ search: '' }, { replace: true });
        });
    }
  }, [location.search, navigate, setUserFromToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await login(name, email, isLoginMode);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-container">

      {/* Decorative background blobs */}
      <div className="blob-purple"></div>
      <div className="blob-indigo"></div>

      <div className="login-card">
        <div className="login-header">
          <div className="logo-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="login-title">Syllabus Tracker</h1>
          <p className="login-subtitle">Collaborate, track progress, and conquer your exams together.</p>
        </div>

        {error && (
          <div className="error-message">
            <svg fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="input-field"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">User Name (Display Name)</label>
            <input
              type="text"
              className="input-field"
              placeholder="What should we call you?"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary login-btn"
          >
            {isSubmitting ? (
              <svg className="spinner" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              isLoginMode ? 'Log In' : 'Create Account'
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            {isLoginMode ? "Don't have an account? " : "Already have an account? "}
          </span>
          <button 
            type="button" 
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setError('');
            }}
            style={{ color: 'var(--brand-primary)', fontWeight: '600', textDecoration: 'underline', padding: '0.25rem' }}
          >
            {isLoginMode ? 'Sign up' : 'Log in instead'}
          </button>
        </div>

        {googleEnabled && (
          <>
            <div className="divider">or</div>

            <button
              type="button"
              className="btn-secondary google-btn"
              onClick={() => {
                window.location.href = 'http://localhost:5000/api/auth/google';
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '0.5rem' }}>
                <path d="M23.444 12.276c0-.777-.07-1.53-.204-2.253H12v4.26h6.421c-.277 1.482-1.113 2.739-2.374 3.585v2.99h3.842c2.247-2.073 3.55-5.127 3.55-8.582z" fill="#4285F4"/>
                <path d="M12 24c3.24 0 5.96-1.07 7.947-2.905l-3.842-2.99C15.138 18.046 13.645 18.8 12 18.8c-2.403 0-4.44-1.62-5.172-3.8H2.862v2.997C4.838 21.824 8.19 24 12 24z" fill="#34A853"/>
                <path d="M6.828 14.999c-.18-.53-.282-1.096-.282-1.695 0-.599.102-1.165.282-1.695V8.611H2.862A9.986 9.986 0 002 12.004c0 1.603.383 3.116 1.062 4.392l3.766-1.397z" fill="#FBBC05"/>
                <path d="M12 4.8c1.404 0 2.666.484 3.656 1.433l2.744-2.744C17.954 2.175 15.244 1 12 1 8.19 1 4.838 3.176 2.862 6.617l3.966 2.987C7.56 6.42 9.597 4.8 12 4.8z" fill="#EA4335"/>
              </svg>
              Sign in with Google
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
