import React, { useCallback, useEffect, useState } from 'react';
import {
  buildLoginUrl,
  fetchPampoSession,
  getDevSessionUser,
  isProductionPampoDomain,
  setDevSessionUser,
  signOutPampoSession,
} from '../services/pampoAuthService';

export default function AuthGate({ children }) {
  const [status, setStatus] = useState('checking');
  const [user, setUser] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const verifySession = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setStatus('checking');
      setErrorMsg('');
    }

    try {
      const result = await fetchPampoSession();
      if (result.status === 'authenticated' && result.user) {
        setUser(result.user);
        setStatus('authenticated');
        return;
      }

      if (isProductionPampoDomain()) {
        setUser(null);
        setStatus('unauthenticated');
        window.location.replace(buildLoginUrl(window.location.href));
        return;
      }

      const devUser = getDevSessionUser();
      if (devUser) {
        setUser(devUser);
        setStatus('authenticated');
        return;
      }

      setUser(null);
      setStatus('unauthenticated');
    } catch (err) {
      if (!isProductionPampoDomain()) {
        const devUser = getDevSessionUser();
        if (devUser) {
          setUser(devUser);
          setStatus('authenticated');
          return;
        }
      }

      setErrorMsg(
        err?.message || 'Não foi possível validar sua sessão no PampoAuth.'
      );
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  useEffect(() => {
    if (!isProductionPampoDomain()) return undefined;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        verifySession({ silent: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [verifySession]);

  const handleEnterDevMode = () => {
    const devUser = setDevSessionUser();
    setUser(devUser);
    setStatus('authenticated');
  };

  if (status === 'authenticated' && user) {
    return children({ user, onSignOut: signOutPampoSession });
  }

  const loginHref = buildLoginUrl(
    typeof window !== 'undefined' ? window.location.href : '/'
  );
  const isProdDomain = isProductionPampoDomain();

  return (
    <div className="min-h-screen w-screen bg-oficina-chassis text-[#f3f1ec] flex flex-col justify-between px-4 py-8 font-sans">
      <div className="w-full max-w-[420px] mx-auto my-auto bg-[#171b19] border border-[#3a3f3c] rounded-sm p-6 sm:p-7 shadow-lg">
        <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#3a3f3c]">
          <img
            src="/icon.png"
            alt="FretFlow"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div>
            <div className="text-sm font-extrabold tracking-wide text-[#f3f1ec] uppercase">
              FretFlow
            </div>
            <div className="text-[11px] font-mono text-[#9c988f]">
              PAMPO TECH SSO // AUTH.PAMPO.TECH
            </div>
          </div>
        </div>

        {status === 'checking' && (
          <div className="space-y-3">
            <div className="text-sm font-semibold text-[#f3f1ec]">
              Verificando autenticação
            </div>
            <p className="text-xs font-mono text-[#9c988f]">
              Validando sessão no PampoAuth...
            </p>
          </div>
        )}

        {status === 'unauthenticated' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-base font-extrabold text-[#f3f1ec]">
                Acesso restrito a contas Pampo Tech
              </h1>
              <p className="mt-1.5 text-xs text-[#cfcbc2] leading-relaxed">
                {isProdDomain
                  ? 'Redirecionando para o login unificado em auth.pampo.tech...'
                  : 'Em produção (*.pampo.tech) o acesso redireciona automaticamente para o login unificado.'}
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={loginHref}
                className="block w-full text-center px-4 py-2.5 bg-oficina-terracotta hover:brightness-110 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-sm transition"
              >
                Entrar com PampoAuth
              </a>

              {!isProdDomain && (
                <button
                  type="button"
                  onClick={handleEnterDevMode}
                  className="w-full px-4 py-2.5 bg-[#242926] hover:bg-[#2f3532] border border-[#3a3f3c] text-[#cfcbc2] font-mono font-bold text-xs uppercase tracking-wider rounded-sm transition"
                >
                  Acessar em Modo Local (Dev)
                </button>
              )}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-base font-extrabold text-[#f3f1ec]">
                Falha ao validar sessão
              </h1>
              <p className="mt-1.5 text-xs font-mono text-rose-300 leading-relaxed">
                {errorMsg}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => verifySession()}
                className="flex-1 px-4 py-2.5 bg-oficina-terracotta hover:brightness-110 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-sm transition"
              >
                Tentar novamente
              </button>
              <a
                href={loginHref}
                className="px-4 py-2.5 bg-[#242926] hover:bg-[#2f3532] border border-[#3a3f3c] text-[#cfcbc2] font-mono font-bold text-xs uppercase tracking-wider rounded-sm transition"
              >
                Login
              </a>
            </div>
          </div>
        )}
      </div>

      <footer className="text-center text-[11px] font-mono text-[#8a867a]">
        FretFlow &middot; Autenticação centralizada auth.pampo.tech
      </footer>
    </div>
  );
}
