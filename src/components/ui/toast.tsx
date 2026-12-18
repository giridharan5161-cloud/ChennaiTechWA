'use client'

import * as React from 'react'
import * as ToastPrimitive from '@radix-ui/react-toast'
import { cn } from '@/lib/utils'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const ToastProvider = ToastPrimitive.Provider

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      'fixed top-0 z-[700] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]',
      className
    )}
    {...props}
  />
))
ToastViewport.displayName = ToastPrimitive.Viewport.displayName

type ToastProps = React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & {
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'loading'
}

const Toast = React.forwardRef<React.ElementRef<typeof ToastPrimitive.Root>, ToastProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    const variants = {
      default: 'border-l-4 border-border',
      success: 'border-l-4 border-success bg-success-light',
      error: 'border-l-4 border-danger bg-danger-light',
      warning: 'border-l-4 border-warning bg-warning-light',
      info: 'border-l-4 border-info bg-info-light',
      loading: 'border-l-4 border-accent bg-accent-light',
    }

    const icons = {
      default: null,
      success: <CheckCircle className="h-5 w-5 text-success" aria-hidden="true" />,
      error: <AlertCircle className="h-5 w-5 text-danger" aria-hidden="true" />,
      warning: <AlertTriangle className="h-5 w-5 text-warning" aria-hidden="true" />,
      info: <Info className="h-5 w-5 text-info" aria-hidden="true" />,
      loading: (
        <svg className="h-5 w-5 text-accent animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ),
    }

    return (
      <ToastPrimitive.Root
        ref={ref}
        className={cn(
          'group pointer-events-auto relative flex w-full items-center gap-3 rounded-lg border p-4 shadow-lg',
          'data-[state=open]:animate-in data-[state=closed]:animate-out',
          'data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full',
          'data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full',
          variants[variant],
          className
        )}
        {...props}
      >
        <div className="flex shrink-0">{icons[variant]}</div>
        <div className="grid flex-1 grid-cols-[auto_max-content] gap-3 items-start">
          <div>
            <ToastPrimitive.Title className="text-sm font-semibold text-text" />
            <ToastPrimitive.Description className="text-sm opacity-90 text-text-muted" />
          </div>
          <ToastPrimitive.Close className="ml-auto rounded-md p-1 text-text-muted hover:bg-border focus:outline-none focus:ring-2 focus:ring-accent">
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Dismiss</span>
          </ToastPrimitive.Close>
        </div>
      </ToastPrimitive.Root>
    )
  }
)
Toast.displayName = ToastPrimitive.Root.displayName

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Action
    ref={ref}
    className={cn('text-sm font-medium text-accent hover:underline', className)}
    {...props}
  />
))
ToastAction.displayName = ToastPrimitive.Action.displayName

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Close
    ref={ref}
    className={cn('ml-auto rounded-md p-1 text-text-muted hover:bg-border focus:outline-none focus:ring-2 focus:ring-accent', className)}
    {...props}
  >
    <X className="h-4 w-4" aria-hidden="true" />
    <span className="sr-only">Dismiss</span>
  </ToastPrimitive.Close>
))
ToastClose.displayName = ToastPrimitive.Close.displayName

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title ref={ref} className={cn('text-sm font-semibold text-text', className)} {...props} />
))
ToastTitle.displayName = ToastPrimitive.Title.displayName

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description ref={ref} className={cn('text-sm opacity-90 text-text-muted', className)} {...props} />
))
ToastDescription.displayName = ToastPrimitive.Description.displayName

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
  type ToastProps,
}