'use client';
import { cn } from '@/lib/utils';
import { Logo } from '../logo';
import { User, type LucideIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { SheetHeader, SheetTitle } from '@/components/ui/sheet';

interface NavLink {
    href: string;
    label: string;
    icon: LucideIcon;
    exact?: boolean;
    count: number;
    mobile?: boolean;
    highlight?: boolean;
}

interface CarrierMobileMenuProps {
    onLinkClick: () => void;
    navLinks: NavLink[];
}

/**
 * @file src/components/carrier/carrier-mobile-menu.tsx
 * @description MOBILE NAVIGATION UNIT [STERILIZED CMD-329]
 * Renders unified links with context awareness.
 * Purged of duplicated array definitions.
 */
export function CarrierMobileMenu({ onLinkClick, navLinks }: CarrierMobileMenuProps) {
    const pathname = usePathname();
    
    // Injecting Profile Link specifically for the Mobile Menu structure
    const allLinks = [
        ...navLinks, 
        { href: '/carrier/profile', label: 'الملف الشخصي والإعدادات', icon: User, exact: true, count: 0, mobile: false }
    ];

    return (
        <div className="flex flex-col h-full">
            <SheetHeader className="p-4 border-b text-right">
                <Logo />
                <SheetTitle className="sr-only">Carrier Menu</SheetTitle>
            </SheetHeader>
            <nav className="flex-grow p-4">
                <ul className="space-y-2">
                    {allLinks.map(link => {
                        const isActive = link.exact ? pathname === link.href : pathname.startsWith(link.href);
                        return (
                            <li key={link.href}>
                                <a
                                    href={link.href}
                                    onClick={onLinkClick}
                                    className={cn(
                                        "flex items-center justify-between gap-4 rounded-lg px-4 py-3 text-lg font-semibold transition-all duration-300",
                                        isActive ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted/50",
                                        link.highlight && !isActive && "border-r-4 border-primary bg-primary/5"
                                    )}
                                >
                                    <div className="flex items-center gap-4">
                                        <link.icon className={cn("h-5 w-5", link.highlight && "text-primary")} />
                                        <span>{link.label}</span>
                                    </div>
                                    {link.count > 0 && (
                                        <Badge variant="destructive" className="bg-orange-500 text-white animate-in zoom-in">
                                            {link.count}
                                        </Badge>
                                    )}
                                </a>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
