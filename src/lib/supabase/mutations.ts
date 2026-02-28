type SupabaseMutation = {
  then: (resolve: (value: { data: unknown; error: unknown }) => void) => unknown
}

export async function mutate<T extends SupabaseMutation>(
  query: T
): Promise<{ data: unknown; error: { message: string } | null }> {
  return new Promise((resolve) => {
    query.then(({ data, error }) => {
      resolve({ data, error: error as { message: string } | null })
    })
  })
}
