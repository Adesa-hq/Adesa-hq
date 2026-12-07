"use client";
import {usePathname} from 'next/navigation';
export default function CareersChrome({publicContent,children}){return usePathname().startsWith('/careers/apply/')?<div id="main-content">{publicContent}</div>:children;}
export function CareersNormalPagesOnly({children}){return usePathname().startsWith('/careers/apply/')?null:children;}
