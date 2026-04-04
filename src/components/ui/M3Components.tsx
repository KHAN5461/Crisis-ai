import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

// Material Symbol Icon Component
interface IconProps {
  name: string;
  filled?: boolean;
  size?: number;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({ name, filled = false, size = 24, className = '' }) => (
  <span 
    className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
    style={{ fontSize: size }}
  >
    {name}
  </span>
);

// Filled Button
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'filled' | 'outlined' | 'text' | 'tonal';
  icon?: string;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'filled', 
  icon, 
  loading,
  className = '',
  disabled,
  ...props 
}) => {
  const baseStyles = "inline-flex items-center justify-center gap-2 font-semibold text-sm transition-all duration-200 disabled:opacity-50";
  
  const variants = {
    filled: "bg-[var(--color-primary)] text-[var(--color-on-primary)] px-6 py-2.5 rounded-full hover:shadow-md active:scale-[0.98]",
    outlined: "border border-[var(--color-outline)] text-[var(--color-primary)] px-6 py-2.5 rounded-full hover:bg-[var(--color-primary-container)]",
    text: "text-[var(--color-primary)] px-3 py-2 rounded-lg hover:bg-[rgba(67,56,202,0.08)]",
    tonal: "bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)] px-6 py-2.5 rounded-full hover:shadow-sm"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : icon && (
        <Icon name={icon} size={20} />
      )}
      {children}
    </button>
  );
};

// FAB Component
interface FABProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  label?: string;
  size?: 'small' | 'medium' | 'large';
  variant?: 'primary' | 'secondary' | 'tertiary';
}

export const FAB: React.FC<FABProps> = ({ 
  icon, 
  label, 
  size = 'medium', 
  variant = 'primary',
  className = '',
  ...props 
}) => {
  const sizes = {
    small: "w-10 h-10",
    medium: "w-14 h-14",
    large: label ? "px-4 h-14" : "w-24 h-24"
  };

  const variants = {
    primary: "bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]",
    secondary: "bg-[var(--color-secondary-container)] text-[var(--color-on-secondary-container)]",
    tertiary: "bg-[var(--color-surface-container)] text-[var(--color-primary)]"
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`
        ${sizes[size]} ${variants[variant]}
        rounded-2xl shadow-lg hover:shadow-xl
        flex items-center justify-center gap-3
        font-semibold transition-shadow
        ${className}
      `}
      {...props}
    >
      <Icon name={icon} size={size === 'large' ? 28 : 24} />
      {label && <span>{label}</span>}
    </motion.button>
  );
};

// Card Component
interface CardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'filled' | 'outlined';
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  variant = 'elevated', 
  className = '',
  onClick 
}) => {
  const variants = {
    elevated: "bg-[var(--color-surface-container)] shadow-sm hover:shadow-md",
    filled: "bg-[var(--color-surface-container-high)]",
    outlined: "bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)]"
  };

  return (
    <motion.div
      whileHover={onClick ? { y: -2 } : undefined}
      className={`
        rounded-xl transition-all duration-200
        ${variants[variant]}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
};

// Chip Component
interface ChipProps {
  label: string;
  variant?: 'assist' | 'filter' | 'input' | 'suggestion';
  color?: 'default' | 'error' | 'warning' | 'success';
  icon?: string;
  selected?: boolean;
  onClick?: () => void;
}

export const Chip: React.FC<ChipProps> = ({ 
  label, 
  variant = 'assist', 
  color = 'default',
  icon,
  selected,
  onClick 
}) => {
  const colors = {
    default: "bg-[var(--color-surface-container-high)] text-[var(--color-on-surface)]",
    error: "bg-[var(--color-error-container)] text-[var(--color-on-error-container)]",
    warning: "bg-[var(--color-warning-container)] text-[var(--color-on-warning-container)]",
    success: "bg-[var(--color-success-container)] text-[var(--color-on-success-container)]"
  };

  return (
    <span
      onClick={onClick}
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5
        text-xs font-medium rounded-lg
        ${colors[color]}
        ${selected ? 'ring-2 ring-[var(--color-primary)]' : ''}
        ${onClick ? 'cursor-pointer hover:opacity-90' : ''}
        transition-all duration-150
      `}
    >
      {icon && <Icon name={icon} size={16} />}
      {label}
    </span>
  );
};

// Switch Component
interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, disabled }) => (
  <button
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`
      relative w-[52px] h-8 rounded-full transition-all duration-200
      ${checked 
        ? 'bg-[var(--color-primary)]' 
        : 'bg-[var(--color-surface-variant)] border-2 border-[var(--color-outline)]'
      }
      ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
    `}
  >
    <span
      className={`
        absolute top-1/2 -translate-y-1/2 rounded-full transition-all duration-200
        ${checked 
          ? 'left-7 w-6 h-6 bg-[var(--color-on-primary)]' 
          : 'left-1 w-4 h-4 bg-[var(--color-outline)]'
        }
      `}
    />
  </button>
);

// Dialog Component
interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ 
  open, 
  onClose, 
  title, 
  children,
  actions 
}) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/30 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-[var(--color-surface-container)] rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
        >
          <div className="p-6 pb-0">
            <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">{title}</h2>
          </div>
          <div className="p-6">{children}</div>
          {actions && (
            <div className="px-6 pb-6 flex justify-end gap-2">
              {actions}
            </div>
          )}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// Text Field Component
interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  supportingText?: string;
  error?: boolean;
  leadingIcon?: string;
  trailingIcon?: string;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  supportingText,
  error,
  leadingIcon,
  trailingIcon,
  className = '',
  ...props
}) => (
  <div className={`space-y-1 ${className}`}>
    <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
      {label}
    </label>
    <div className="relative">
      {leadingIcon && (
        <Icon 
          name={leadingIcon} 
          size={20} 
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" 
        />
      )}
      <input
        className={`
          w-full px-4 py-3.5 rounded-xl
          bg-[var(--color-surface-variant)]
          text-[var(--color-on-surface)]
          placeholder:text-[var(--color-outline)]
          focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]
          transition-all duration-200
          ${leadingIcon ? 'pl-12' : ''}
          ${trailingIcon ? 'pr-12' : ''}
          ${error ? 'ring-2 ring-[var(--color-error)]' : ''}
        `}
        {...props}
      />
      {trailingIcon && (
        <Icon 
          name={trailingIcon} 
          size={20} 
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" 
        />
      )}
    </div>
    {supportingText && (
      <p className={`text-xs ${error ? 'text-[var(--color-error)]' : 'text-[var(--color-on-surface-variant)]'}`}>
        {supportingText}
      </p>
    )}
  </div>
);

// Select Component
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  className = '',
  ...props
}) => (
  <div className={`space-y-1 ${className}`}>
    <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
      {label}
    </label>
    <div className="relative">
      <select
        className={`
          w-full px-4 py-3.5 rounded-xl appearance-none
          bg-[var(--color-surface-variant)]
          text-[var(--color-on-surface)]
          focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]
          transition-all duration-200
          cursor-pointer
        `}
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <Icon 
        name="expand_more" 
        size={20} 
        className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)] pointer-events-none" 
      />
    </div>
  </div>
);

// List Item Component
interface ListItemProps {
  leading?: React.ReactNode;
  headline: string;
  supportingText?: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
}

export const ListItem: React.FC<ListItemProps> = ({
  leading,
  headline,
  supportingText,
  trailing,
  onClick
}) => (
  <div
    onClick={onClick}
    className={`
      flex items-center gap-4 px-4 py-3 rounded-xl
      transition-colors duration-150
      ${onClick ? 'cursor-pointer hover:bg-[var(--color-surface-variant)]' : ''}
    `}
  >
    {leading && (
      <div className="shrink-0">{leading}</div>
    )}
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-[var(--color-on-surface)] truncate">{headline}</p>
      {supportingText && (
        <p className="text-xs text-[var(--color-on-surface-variant)] truncate">{supportingText}</p>
      )}
    </div>
    {trailing && (
      <div className="shrink-0">{trailing}</div>
    )}
  </div>
);

// Avatar Component
interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'small' | 'medium' | 'large';
  status?: 'online' | 'offline' | 'busy';
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'medium',
  status
}) => {
  const sizes = {
    small: 'w-8 h-8 text-xs',
    medium: 'w-10 h-10 text-sm',
    large: 'w-14 h-14 text-base'
  };

  const statusColors = {
    online: 'bg-[var(--color-success)]',
    offline: 'bg-[var(--color-outline)]',
    busy: 'bg-[var(--color-error)]'
  };

  const initials = name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="relative">
      <div className={`
        ${sizes[size]}
        rounded-full overflow-hidden
        bg-[var(--color-primary-container)]
        flex items-center justify-center
        font-medium text-[var(--color-on-primary-container)]
      `}>
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          initials || <Icon name="person" size={size === 'small' ? 16 : size === 'medium' ? 20 : 28} />
        )}
      </div>
      {status && (
        <span className={`
          absolute bottom-0 right-0
          w-3 h-3 rounded-full border-2 border-[var(--color-surface-container)]
          ${statusColors[status]}
        `} />
      )}
    </div>
  );
};

// Top App Bar Component
interface TopAppBarProps {
  title: string;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  title,
  leading,
  actions
}) => (
  <header className="sticky top-0 z-50 bg-[var(--color-surface-container)] shadow-sm">
    <div className="h-16 px-4 flex items-center gap-4 max-w-7xl mx-auto">
      {leading}
      <h1 className="text-xl font-semibold text-[var(--color-on-surface)] flex-1">{title}</h1>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  </header>
);

// Navigation Bar (Bottom) Component
interface NavItem {
  id: string;
  icon: string;
  label: string;
}

interface NavigationBarProps {
  items: NavItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export const NavigationBar: React.FC<NavigationBarProps> = ({
  items,
  activeId,
  onChange
}) => (
  <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--color-surface-container)] border-t border-[var(--color-outline-variant)] pb-safe">
    <div className="flex justify-around items-center h-20 px-2">
      {items.map(item => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className="flex flex-col items-center gap-1 px-4 py-2"
          >
            <div className={`
              px-5 py-1 rounded-full transition-all duration-200
              ${isActive ? 'bg-[var(--color-primary-container)]' : ''}
            `}>
              <Icon 
                name={item.icon} 
                filled={isActive}
                size={24}
                className={isActive ? 'text-[var(--color-on-primary-container)]' : 'text-[var(--color-on-surface-variant)]'}
              />
            </div>
            <span className={`
              text-xs font-medium
              ${isActive ? 'text-[var(--color-on-surface)]' : 'text-[var(--color-on-surface-variant)]'}
            `}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);

// Menu Component
interface MenuProps {
  trigger: React.ReactNode;
  items: { icon?: string; label: string; onClick: () => void; danger?: boolean }[];
}

export const Menu: React.FC<MenuProps> = ({ trigger, items }) => {
  const [open, setOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={menuRef} className="relative">
      <div onClick={() => setOpen(!open)}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            className="absolute right-0 top-full mt-2 min-w-[160px] py-2 bg-[var(--color-surface-container)] rounded-xl shadow-lg z-50"
          >
            {items.map((item, i) => (
              <button
                key={i}
                onClick={() => {
                  item.onClick();
                  setOpen(false);
                }}
                className={`
                  w-full px-4 py-2.5 text-left text-sm font-medium
                  flex items-center gap-3
                  hover:bg-[var(--color-surface-variant)] transition-colors
                  ${item.danger ? 'text-[var(--color-error)]' : 'text-[var(--color-on-surface)]'}
                `}
              >
                {item.icon && <Icon name={item.icon} size={18} />}
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
