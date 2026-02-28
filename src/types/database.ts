export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          role: 'admin' | 'technician'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          role: 'admin' | 'technician'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          role?: 'admin' | 'technician'
          created_at?: string
          updated_at?: string
        }
      }
      machines: {
        Row: {
          id: string
          name: string
          model: string | null
          serial_number: string | null
          location: string | null
          status: 'running' | 'maintenance_due' | 'breakdown'
          photo_url: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          model?: string | null
          serial_number?: string | null
          location?: string | null
          status?: 'running' | 'maintenance_due' | 'breakdown'
          photo_url?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          model?: string | null
          serial_number?: string | null
          location?: string | null
          status?: 'running' | 'maintenance_due' | 'breakdown'
          photo_url?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      work_orders: {
        Row: {
          id: string
          machine_id: string
          created_by: string
          assigned_to: string | null
          issue_type: 'mechanical' | 'electrical' | 'hydraulic' | 'pneumatic' | 'instrumentation' | 'other'
          priority: 'low' | 'medium' | 'high' | 'critical'
          status: 'open' | 'in_progress' | 'on_hold' | 'closed' | 'cancelled'
          description: string
          resolution_notes: string | null
          photo_url: string | null
          created_at: string
          updated_at: string
          started_at: string | null
          completed_at: string | null
        }
        Insert: {
          id?: string
          machine_id: string
          created_by: string
          assigned_to?: string | null
          issue_type: 'mechanical' | 'electrical' | 'hydraulic' | 'pneumatic' | 'instrumentation' | 'other'
          priority: 'low' | 'medium' | 'high' | 'critical'
          status?: 'open' | 'in_progress' | 'on_hold' | 'closed' | 'cancelled'
          description: string
          resolution_notes?: string | null
          photo_url?: string | null
          created_at?: string
          updated_at?: string
          started_at?: string | null
          completed_at?: string | null
        }
        Update: {
          id?: string
          machine_id?: string
          created_by?: string
          assigned_to?: string | null
          issue_type?: 'mechanical' | 'electrical' | 'hydraulic' | 'pneumatic' | 'instrumentation' | 'other'
          priority?: 'low' | 'medium' | 'high' | 'critical'
          status?: 'open' | 'in_progress' | 'on_hold' | 'closed' | 'cancelled'
          description?: string
          resolution_notes?: string | null
          photo_url?: string | null
          created_at?: string
          updated_at?: string
          started_at?: string | null
          completed_at?: string | null
        }
      }
      pm_schedules: {
        Row: {
          id: string
          machine_id: string
          task_name: string
          frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_due: string
          last_completed: string | null
          status: 'pending' | 'completed' | 'overdue'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          task_name: string
          frequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_due: string
          last_completed?: string | null
          status?: 'pending' | 'completed' | 'overdue'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          task_name?: string
          frequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
          next_due?: string
          last_completed?: string | null
          status?: 'pending' | 'completed' | 'overdue'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      downtime_logs: {
        Row: {
          id: string
          machine_id: string
          logged_by: string
          reason: string
          started_at: string
          ended_at: string | null
          duration_minutes: number | null
          created_at: string
        }
        Insert: {
          id?: string
          machine_id: string
          logged_by: string
          reason: string
          started_at: string
          ended_at?: string | null
          duration_minutes?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          machine_id?: string
          logged_by?: string
          reason?: string
          started_at?: string
          ended_at?: string | null
          duration_minutes?: number | null
          created_at?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}
