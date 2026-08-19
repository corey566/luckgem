import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';
import BottomSalesNav from './BottomSalesNav';

function PublicMotion() {
  const location = useLocation();

  useEffect(() => {
    // Editorial content stays still. We only use interaction on controls, menus and the loader.
    document.querySelectorAll<HTMLElement>('[data-ref-reveal]').forEach((node) => node.classList.add('ref-visible'));
  }, [location.pathname]);

  return null;
}

export default function Layout() {
  return <>
    <Header />
    <PublicMotion />
    <Outlet />
    <Footer />
    <BottomSalesNav />
  </>;
}
