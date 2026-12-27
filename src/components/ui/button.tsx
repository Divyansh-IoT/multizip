import type {ComponentProps} from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva} from 'class-variance-authority'
import {twMerge} from 'tailwind-merge'
const variants=cva('inline-flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer transition-colors hover:bg-[var(--hover)] aria-pressed:bg-[var(--selected)] aria-pressed:text-[var(--accent)]')
export function Button({asChild,className,...props}:ComponentProps<'button'> & {asChild?:boolean}){
 const Component=asChild?Slot:'button'
 return <Component className={twMerge(variants(),className)} {...props}/>
}
