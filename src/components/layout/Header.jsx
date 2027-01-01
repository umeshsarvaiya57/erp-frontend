import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, LogOut, Sun, Moon, Settings } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import { Dropdown } from '../ui/Dropdown';
import { Avatar } from '../ui/Avatar';
import { resolveAssetUrl, formatLabel } from '../../utils/formatters';

export const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="h-12 sm:h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 shrink-0 select-none print:hidden">
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onMenuClick}
          className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 transition-colors lg:hidden shrink-0"
          aria-label="Toggle mobile menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 hidden sm:block">
          Signed in as: <span className="font-bold text-slate-900 dark:text-white">{user?.name}</span>
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          onClick={toggleTheme}
          className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 transition-colors shrink-0"
          aria-label="Toggle theme mode"
        >
          {isDark ? <Sun className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
        </button>

        <Dropdown
          trigger={
            <div className="flex items-center gap-2 hover:opacity-85 transition-opacity">
              <Avatar
                src={resolveAssetUrl(user?.business?.logo)}
                name={user?.name}
                size="sm"
              />
              <div className="text-left hidden md:block">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block leading-none">{user?.name}</span>
                <span className="text-[10px] text-slate-400 font-semibold uppercase block mt-0.5">{formatLabel(user?.role)}</span>
              </div>
            </div>
          }
          items={[
            {
              label: 'Shop Settings',
              icon: <Settings className="h-4 w-4" />,
              onClick: () => navigate('/settings/business')
            },
            {
              label: 'Sign Out',
              icon: <LogOut className="h-4 w-4" />,
              danger: true,
              onClick: logout
            }
          ]}
        />
      </div>
    </header>
  );
};

export default Header;
