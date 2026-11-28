const make = (path) =>
  function Icon({ size = 20, ...props }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        {path}
      </svg>
    );
  };

export const SearchIcon = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const UserIcon = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>);
export const BagIcon = make(<><path d="M5 8h14l-1 13H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>);
export const MenuIcon = make(<><path d="M4 9h16" /><path d="M4 15h10" /></>);
export const CloseIcon = make(<path d="m6 6 12 12M18 6 6 18" />);
export const ChevronIcon = make(<path d="m6 9 6 6 6-6" />);
export const HeartIcon = make(<path d="M12 20s-8-4.7-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.300-8 11-8 11z" />);
export const FilterIcon = make(<path d="M4 6h16M7 12h10M10 18h4" />);
export const CashIcon = make(<><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>);
export const TruckIcon = make(<><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></>);
export const SwapIcon = make(<path d="M4 8h13l-3-3M20 16H7l3 3" />);
export const ShieldIcon = make(<><path d="M12 3 5 6v6c0 5 7 9 7 9s7-4 7-9V6z" /><path d="m9 12 2 2 4-4" /></>);
export const ChatIcon = make(<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.6A8 8 0 1 1 21 12z" />);
