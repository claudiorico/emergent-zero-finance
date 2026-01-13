// Mock authentication system for development without Firebase
const MOCK_USERS_KEY = 'zeroshare_mock_users';
const MOCK_SESSION_KEY = 'zeroshare_mock_session';

class MockAuthService {
  constructor() {
    this.currentUser = this.loadSession();
  }

  loadSession() {
    const session = localStorage.getItem(MOCK_SESSION_KEY);
    return session ? JSON.parse(session) : null;
  }

  saveSession(user) {
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(user));
    this.currentUser = user;
  }

  clearSession() {
    localStorage.removeItem(MOCK_SESSION_KEY);
    this.currentUser = null;
  }

  getUsers() {
    const users = localStorage.getItem(MOCK_USERS_KEY);
    return users ? JSON.parse(users) : [];
  }

  saveUsers(users) {
    localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
  }

  async signInWithEmailAndPassword(email, password) {
    const users = this.getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
      throw new Error('Email ou senha incorretos');
    }

    const mockUser = {
      uid: user.id,
      email: user.email,
      displayName: user.email.split('@')[0]
    };

    this.saveSession(mockUser);
    return { user: mockUser };
  }

  async createUserWithEmailAndPassword(email, password) {
    const users = this.getUsers();
    
    if (users.find(u => u.email === email)) {
      throw new Error('Este email já está cadastrado');
    }

    const newUser = {
      id: `user_${Date.now()}`,
      email,
      password,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    const mockUser = {
      uid: newUser.id,
      email: newUser.email,
      displayName: email.split('@')[0]
    };

    this.saveSession(mockUser);
    return { user: mockUser };
  }

  async signInWithPopup() {
    // Mock Google sign in
    const email = `demo${Date.now()}@google.com`;
    const mockUser = {
      uid: `google_${Date.now()}`,
      email,
      displayName: 'Demo User'
    };

    this.saveSession(mockUser);
    return { user: mockUser };
  }

  async signOut() {
    this.clearSession();
  }

  onAuthStateChanged(callback) {
    // Immediately call with current user
    setTimeout(() => callback(this.currentUser), 0);
    
    // Return unsubscribe function
    return () => {};
  }

  getCurrentUser() {
    return this.currentUser;
  }
}

export const mockAuth = new MockAuthService();
