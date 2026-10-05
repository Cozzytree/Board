import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/lib')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="h-screen w-full flex items-center justify-center">
    </div>
  )
}
