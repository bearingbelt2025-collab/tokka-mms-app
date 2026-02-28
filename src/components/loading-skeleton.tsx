import { Card, CardContent } from '@/components/ui/card'

export function LoadingSkeleton() {
  return (
    <div className="p-4 lg:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-32 bg-secondary rounded animate-pulse" />
          <div className="h-3 w-20 bg-secondary rounded animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-4 pb-3">
              <div className="space-y-2">
                <div className="h-3 w-20 bg-secondary rounded animate-pulse" />
                <div className="h-8 w-16 bg-secondary rounded animate-pulse" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardContent className="py-3">
              <div className="h-12 bg-secondary rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
