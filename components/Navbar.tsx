import Link from 'next/link'

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 border-b">
      <Link href="/" className="text-xl font-bold tracking-tight">
        Snip-Z
      </Link>
      <div className="flex gap-4 text-sm">
        <Link href="/dashboard" className="hover:underline">Dashboard</Link>
      </div>
    </nav>
  )
}
