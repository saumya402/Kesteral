import React from 'react';

const paths=<><path d="M13 40.5 C19 40.5 25 38 31 33.5 C35 30.5 38 27.5 41 26.5 C43 22.8 48 22.8 49.8 26.2 L54 27.6 L50.2 29.8 C50 33.6 47.2 36.8 43.2 38.2 C38 46 27 49 15 46.5 L13 46.5 Z"/><path d="M13.5 41 L5 43 L10.5 45 L4.5 49.5 L12 48.5 L9 53 L16.5 47.5 Z"/><path d="M29 34 C23.5 28.5 20.5 19 24 8 C28 9.5 31.5 12.5 34.5 16.5 C38 21 40 26 41 31 C37.5 30.5 33 31 29 34 Z"/><path d="M27 36 C21 33 15.5 27 13.5 20 C18 20.5 23 23 27 27 Z" opacity=".9"/></>;
export default function Logo({variant='wordmark',size=36,className=''}){
  const mark=variant==='mark';
  const svg=<svg role="img" aria-label="Kestrel logo" viewBox="0 0 64 64" width={size} height={size} className="shrink-0">{!mark&&<rect width="64" height="64" rx="14" fill="#0E7490"/>}<g fill="#FFF">{paths}</g></svg>;
  if(variant==='wordmark')return <span className={`inline-flex items-center gap-3 ${className}`}>{svg}<span className="font-semibold text-lg" style={{fontFamily:'Manrope, Inter, sans-serif'}}>Kestrel</span></span>;
  return <span className={`inline-flex ${className}`}>{svg}</span>;
}
