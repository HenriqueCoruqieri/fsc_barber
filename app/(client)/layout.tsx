import Footer from "../_components/footer"

interface ClientLayoutProps {
  children: React.ReactNode
}

const ClientLayout = ({ children }: ClientLayoutProps) => {
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  )
}

export default ClientLayout
