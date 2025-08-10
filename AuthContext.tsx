
import React, { useState, useContext, createContext, useMemo } from 'react';
import type { User } from '../types.ts';
import { findUserByCredentials } from '../services/mockApiService.ts';

export interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (username: string, password_raw: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    const login = (username: string, password_raw: string): Promise<void> => {
        setLoading(true);
        return new Promise((resolve, reject) => {
            setTimeout(async () => {
                try {
                    const foundUser = await findUserByCredentials(username, password_raw);
                    if (foundUser) {
                        setUser({ id: foundUser.id, username: foundUser.username, role: foundUser.role });
                        resolve();
                    } else {
                        reject(new Error("Usuario o contraseña incorrectos"));
                    }
                } catch (error) {
                    const message = error instanceof Error ? error.message : "Ocurrió un error desconocido";
                    reject(new Error(message));
                } finally {
                    setLoading(false);
                }
            }, 500);
        });
    };

    const logout = () => {
        setUser(null);
    };

    const value = useMemo(() => ({ user, loading, login, logout }), [user, loading]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
