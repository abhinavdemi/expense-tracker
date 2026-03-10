export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          base_currency: string
          monthly_budget: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          base_currency?: string
          monthly_budget?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          base_currency?: string
          monthly_budget?: number | null
          updated_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          user_id: string | null
          name: string
          slug: string
          icon: string
          color: string
          is_default: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          slug: string
          icon?: string
          color?: string
          is_default?: boolean
          created_at?: string
        }
        Update: {
          name?: string
          slug?: string
          icon?: string
          color?: string
        }
      }
      tags: {
        Row: {
          id: string
          user_id: string
          name: string
          color: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          color?: string
          created_at?: string
        }
        Update: {
          name?: string
          color?: string
        }
      }
      expenses: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          amount: number
          original_amount: number
          original_currency: string
          exchange_rate: number
          category_id: string
          receipt_url: string | null
          receipt_ocr_data: Json | null
          is_recurring: boolean
          recurring_template_id: string | null
          recurring_config: Json | null
          expense_date: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          amount: number
          original_amount: number
          original_currency: string
          exchange_rate?: number
          category_id: string
          receipt_url?: string | null
          receipt_ocr_data?: Json | null
          is_recurring?: boolean
          recurring_template_id?: string | null
          recurring_config?: Json | null
          expense_date: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          amount?: number
          original_amount?: number
          original_currency?: string
          exchange_rate?: number
          category_id?: string
          receipt_url?: string | null
          receipt_ocr_data?: Json | null
          is_recurring?: boolean
          recurring_config?: Json | null
          expense_date?: string
          updated_at?: string
        }
      }
      expense_tags: {
        Row: {
          expense_id: string
          tag_id: string
        }
        Insert: {
          expense_id: string
          tag_id: string
        }
        Update: never
      }
      recurring_templates: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          amount: number
          currency: string
          category_id: string
          recurring_config: Json
          next_due_date: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          amount: number
          currency: string
          category_id: string
          recurring_config: Json
          next_due_date: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          amount?: number
          currency?: string
          category_id?: string
          recurring_config?: Json
          next_due_date?: string
          is_active?: boolean
          updated_at?: string
        }
      }
      budgets: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          month: string
          limit_amount: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category_id?: string | null
          month: string
          limit_amount: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          limit_amount?: number
          updated_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          title: string
          message: string
          data: Json | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          title: string
          message: string
          data?: Json | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          is_read?: boolean
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
