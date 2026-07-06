import { useEffect } from 'react';

export default function SecurityGuard() {
  useEffect(() => {
    // 1. Disable Right Click
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // 2. Disable DevTools Shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
      }
      // Ctrl+Shift+I (Inspect)
      if (e.ctrlKey && e.shiftKey && e.key === 'I') {
        e.preventDefault();
      }
      // Ctrl+Shift+J (Console)
      if (e.ctrlKey && e.shiftKey && e.key === 'J') {
        e.preventDefault();
      }
      // Ctrl+U (View Source)
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault();
      }
      // Ctrl+S (Save Page)
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
      }
    };

    // 3. Console Warning
    const warningStyle = 'color: red; font-size: 40px; font-weight: bold; text-shadow: 2px 2px black;';
    const subStyle = 'color: white; font-size: 18px; background: #333; padding: 5px;';
    
    console.log('%cSTOP!', warningStyle);
    console.log('%cThis is a browser feature intended for developers. If someone told you to copy and paste something here to "hack" or "control" the site, it is a scam.', subStyle);
    console.log('%cSecurity is handled server-side. Unauthorized access attempts are logged.', 'color: yellow; font-weight: bold;');

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return null;
}
