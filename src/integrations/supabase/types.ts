export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          new_data: Json | null
          old_data: Json | null
          organization_id: string
          record_id: string
          record_label: string | null
          table_name: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          organization_id: string
          record_id: string
          record_label?: string | null
          table_name: string
          user_email: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string
          record_id?: string
          record_label?: string | null
          table_name?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      builders: {
        Row: {
          code: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "builders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_payroll_reconciliations: {
        Row: {
          adjustment_notes: string | null
          amount_paid: number | null
          created_at: string
          crew_id: string
          id: string
          labor_allowance_snapshot: number | null
          month: number
          organization_id: string
          payment_notes: string | null
          payroll_used_amount: number | null
          quickbooks_amount: number | null
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          adjustment_notes?: string | null
          amount_paid?: number | null
          created_at?: string
          crew_id: string
          id?: string
          labor_allowance_snapshot?: number | null
          month: number
          organization_id: string
          payment_notes?: string | null
          payroll_used_amount?: number | null
          quickbooks_amount?: number | null
          updated_at?: string
          year: number
        }
        Update: {
          adjustment_notes?: string | null
          amount_paid?: number | null
          created_at?: string
          crew_id?: string
          id?: string
          labor_allowance_snapshot?: number | null
          month?: number
          organization_id?: string
          payment_notes?: string | null
          payroll_used_amount?: number | null
          quickbooks_amount?: number | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "commission_payroll_reconciliations_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_payroll_reconciliations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_report_notes: {
        Row: {
          created_at: string
          crew_id: string
          id: string
          month: number
          notes: string
          organization_id: string
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id: string
          id?: string
          month: number
          notes?: string
          organization_id: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          crew_id?: string
          id?: string
          month?: number
          notes?: string
          organization_id?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "commission_report_notes_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_report_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      concrete_mixes: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concrete_mixes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_daily_notes: {
        Row: {
          created_at: string
          created_by: string | null
          crew_id: string
          id: string
          note_date: string
          notes: string | null
          organization_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          crew_id: string
          id?: string
          note_date: string
          notes?: string | null
          organization_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          crew_id?: string
          id?: string
          note_date?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crew_daily_notes_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_daily_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_member_rates: {
        Row: {
          created_at: string
          crew_member_id: string
          hourly_rate: number
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_member_id: string
          hourly_rate: number
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          crew_member_id?: string
          hourly_rate?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_member_rates_crew_member_id_fkey"
            columns: ["crew_member_id"]
            isOneToOne: true
            referencedRelation: "crew_members"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_members: {
        Row: {
          created_at: string
          crew_id: string | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          crew_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_members_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      crews: {
        Row: {
          color: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          is_subcontractor: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_subcontractor?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_subcontractor?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_notes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note_date: string
          notes: string | null
          organization_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note_date: string
          notes?: string | null
          organization_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note_date?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inspection_types: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspection_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      inspectors: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inspectors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_extras: {
        Row: {
          amount: number | null
          builder_name: string
          created_at: string
          created_by: string | null
          description: string
          entry_date: string
          id: string
          invoice_complete: boolean
          invoice_number: string | null
          location_name: string | null
          lot_number: string | null
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          builder_name: string
          created_at?: string
          created_by?: string | null
          description: string
          entry_date?: string
          id?: string
          invoice_complete?: boolean
          invoice_number?: string | null
          location_name?: string | null
          lot_number?: string | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          amount?: number | null
          builder_name?: string
          created_at?: string
          created_by?: string | null
          description?: string
          entry_date?: string
          id?: string
          invoice_complete?: boolean
          invoice_number?: string | null
          location_name?: string | null
          lot_number?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_extras_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          display_order: number
          id: string
          organization_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          organization_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          organization_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          invite_code: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          invite_code: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          invite_code?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      phases: {
        Row: {
          created_at: string
          default_to_be_invoiced: boolean
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          phase_type: string | null
          pl_section: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_to_be_invoiced?: boolean
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          phase_type?: string | null
          pl_section?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_to_be_invoiced?: boolean
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          phase_type?: string | null
          pl_section?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "phases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          default_organization_id: string | null
          display_name: string | null
          email: string | null
          id: string
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_organization_id?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_organization_id?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_organization_id_fkey"
            columns: ["default_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      project_commissions: {
        Row: {
          calc_method: string
          created_at: string | null
          crew_id: string
          id: string
          notes: string | null
          organization_id: string
          override_amount: number | null
          pct_of_invoice: number | null
          project_id: string
          rate_per_cy: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          calc_method?: string
          created_at?: string | null
          crew_id: string
          id?: string
          notes?: string | null
          organization_id: string
          override_amount?: number | null
          pct_of_invoice?: number | null
          project_id: string
          rate_per_cy?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_method?: string
          created_at?: string | null
          crew_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          override_amount?: number | null
          pct_of_invoice?: number | null
          project_id?: string
          rate_per_cy?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_commissions_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_commissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_commissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_documents: {
        Row: {
          category: string
          content_type: string | null
          created_at: string
          created_by: string | null
          drive_file_id: string | null
          drive_file_url: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          organization_id: string
          project_id: string
          storage_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          content_type?: string | null
          created_at?: string
          created_by?: string | null
          drive_file_id?: string | null
          drive_file_url?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          organization_id: string
          project_id: string
          storage_type?: string
          updated_at?: string
        }
        Update: {
          category?: string
          content_type?: string | null
          created_at?: string
          created_by?: string | null
          drive_file_id?: string | null
          drive_file_url?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          organization_id?: string
          project_id?: string
          storage_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_drive_folders: {
        Row: {
          category: string
          created_at: string | null
          drive_folder_id: string
          id: string
          organization_id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          drive_folder_id: string
          id?: string
          organization_id: string
          project_id: string
        }
        Update: {
          category?: string
          created_at?: string | null
          drive_folder_id?: string
          id?: string
          organization_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_drive_folders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_drive_folders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_labor_employees: {
        Row: {
          created_at: string | null
          crew_employee_id: string | null
          employee_name: string
          hourly_rate: number
          hours: number
          id: string
          labor_entry_id: string
          line_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          crew_employee_id?: string | null
          employee_name: string
          hourly_rate?: number
          hours?: number
          id?: string
          labor_entry_id: string
          line_cost?: never
        }
        Update: {
          created_at?: string | null
          crew_employee_id?: string | null
          employee_name?: string
          hourly_rate?: number
          hours?: number
          id?: string
          labor_entry_id?: string
          line_cost?: never
        }
        Relationships: [
          {
            foreignKeyName: "project_labor_employees_labor_entry_id_fkey"
            columns: ["labor_entry_id"]
            isOneToOne: false
            referencedRelation: "project_labor_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      project_labor_entries: {
        Row: {
          created_at: string | null
          crew_id: string | null
          entry_date: string
          entry_mode: string
          id: string
          notes: string | null
          organization_id: string
          pl_section: string
          project_id: string
          total_cost: number | null
          total_hours: number | null
          total_rate: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          crew_id?: string | null
          entry_date: string
          entry_mode: string
          id?: string
          notes?: string | null
          organization_id: string
          pl_section: string
          project_id: string
          total_cost?: never
          total_hours?: number | null
          total_rate?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          crew_id?: string | null
          entry_date?: string
          entry_mode?: string
          id?: string
          notes?: string | null
          organization_id?: string
          pl_section?: string
          project_id?: string
          total_cost?: never
          total_hours?: number | null
          total_rate?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_labor_entries_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_labor_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_labor_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_materials_costs: {
        Row: {
          amount: number
          created_at: string | null
          description: string
          display_order: number | null
          id: string
          organization_id: string
          pl_section: string
          project_id: string
          updated_at: string | null
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string | null
          description: string
          display_order?: number | null
          id?: string
          organization_id: string
          pl_section: string
          project_id: string
          updated_at?: string | null
          vendor?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string
          display_order?: number | null
          id?: string
          organization_id?: string
          pl_section?: string
          project_id?: string
          updated_at?: string | null
          vendor?: string | null
        }
        Relationships: []
      }
      project_other_costs: {
        Row: {
          amount: number
          created_at: string | null
          description: string
          display_order: number | null
          id: string
          organization_id: string
          pl_section: string
          project_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string | null
          description: string
          display_order?: number | null
          id?: string
          organization_id: string
          pl_section: string
          project_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string
          display_order?: number | null
          id?: string
          organization_id?: string
          pl_section?: string
          project_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_other_costs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_other_costs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_pl_revenue: {
        Row: {
          base_house: number | null
          created_at: string | null
          extras: number | null
          id: string
          labor_override: number | null
          notes: string | null
          organization_id: string
          project_id: string
          sales_price: number | null
          section: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_house?: number | null
          created_at?: string | null
          extras?: number | null
          id?: string
          labor_override?: number | null
          notes?: string | null
          organization_id: string
          project_id: string
          sales_price?: number | null
          section: string
          updated_at?: string | null
        }
        Update: {
          base_house?: number | null
          created_at?: string | null
          extras?: number | null
          id?: string
          labor_override?: number | null
          notes?: string | null
          organization_id?: string
          project_id?: string
          sales_price?: number | null
          section?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_pl_revenue_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_pl_revenue_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_statuses: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_statuses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          authorization_numbers: string | null
          basement_type: string | null
          builder_id: string | null
          county: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          exclude_from_commission: boolean
          full_address: string | null
          google_drive_folder_id: string | null
          google_drive_url: string | null
          id: string
          is_archived: boolean
          location_id: string | null
          lot_number: string
          notes: string | null
          organization_id: string
          permit_number: string | null
          status_changed_at: string | null
          status_id: string
          updated_at: string
          wall_height: string | null
        }
        ComputedFields: never
        Insert: {
          authorization_numbers?: string | null
          basement_type?: string | null
          builder_id?: string | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          exclude_from_commission?: boolean
          full_address?: string | null
          google_drive_folder_id?: string | null
          google_drive_url?: string | null
          id?: string
          is_archived?: boolean
          location_id?: string | null
          lot_number: string
          notes?: string | null
          organization_id: string
          permit_number?: string | null
          status_changed_at?: string | null
          status_id: string
          updated_at?: string
          wall_height?: string | null
        }
        Update: {
          authorization_numbers?: string | null
          basement_type?: string | null
          builder_id?: string | null
          county?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          exclude_from_commission?: boolean
          full_address?: string | null
          google_drive_folder_id?: string | null
          google_drive_url?: string | null
          id?: string
          is_archived?: boolean
          location_id?: string | null
          lot_number?: string
          notes?: string | null
          organization_id?: string
          permit_number?: string | null
          status_changed_at?: string | null
          status_id?: string
          updated_at?: string
          wall_height?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "project_statuses"
            referencedColumns: ["id"]
          },
        ]
      }
      pump_vendors: {
        Row: {
          code: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pump_vendors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_entries: {
        Row: {
          additive_1_percent_he: boolean
          additive_2_percent_he: boolean
          additive_hot_water: boolean
          cancellation_reason: string | null
          concrete_mix_id: string | null
          concrete_notes: string | null
          created_at: string
          created_by: string | null
          crew_hours: number | null
          crew_id: string | null
          crew_labor_cost_override: number | null
          crew_notes: string | null
          crew_yards_poured: number | null
          deleted: boolean
          deleted_at: string | null
          deleted_by: string | null
          did_not_work: boolean
          display_order: number
          id: string
          inspection_amount: number | null
          inspection_invoice_number: string | null
          inspection_no_charge: boolean
          inspection_notes: string | null
          inspection_type_id: string | null
          inspector_id: string | null
          invoice_complete: boolean
          invoice_number: string | null
          is_cancelled: boolean
          not_working_reason: string | null
          notes: string | null
          order_number: string | null
          order_status: string | null
          organization_id: string
          phase_id: string | null
          project_id: string | null
          pump_invoice_amount: number | null
          pump_invoice_number: string | null
          pump_notes: string | null
          pump_vendor_id: string | null
          qty_ordered: string | null
          ready_mix_invoice_amount: number | null
          ready_mix_invoice_number: string | null
          ready_mix_yards_billed: number | null
          rescheduled_from_date: string | null
          rescheduled_from_entry_id: string | null
          rescheduled_to_date: string | null
          scheduled_date: string
          start_time: string | null
          stone_invoice_amount: number | null
          stone_invoice_number: string | null
          stone_notes: string | null
          stone_supplier_id: string | null
          stone_tons_billed: number | null
          stone_type_id: string | null
          sub_invoice_amount: number | null
          sub_invoice_number: string | null
          sub_will_invoice: boolean
          supplier_id: string | null
          to_be_invoiced: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additive_1_percent_he?: boolean
          additive_2_percent_he?: boolean
          additive_hot_water?: boolean
          cancellation_reason?: string | null
          concrete_mix_id?: string | null
          concrete_notes?: string | null
          created_at?: string
          created_by?: string | null
          crew_hours?: number | null
          crew_id?: string | null
          crew_labor_cost_override?: number | null
          crew_notes?: string | null
          crew_yards_poured?: number | null
          deleted?: boolean
          deleted_at?: string | null
          deleted_by?: string | null
          did_not_work?: boolean
          display_order?: number
          id?: string
          inspection_amount?: number | null
          inspection_invoice_number?: string | null
          inspection_no_charge?: boolean
          inspection_notes?: string | null
          inspection_type_id?: string | null
          inspector_id?: string | null
          invoice_complete?: boolean
          invoice_number?: string | null
          is_cancelled?: boolean
          not_working_reason?: string | null
          notes?: string | null
          order_number?: string | null
          order_status?: string | null
          organization_id: string
          phase_id?: string | null
          project_id?: string | null
          pump_invoice_amount?: number | null
          pump_invoice_number?: string | null
          pump_notes?: string | null
          pump_vendor_id?: string | null
          qty_ordered?: string | null
          ready_mix_invoice_amount?: number | null
          ready_mix_invoice_number?: string | null
          ready_mix_yards_billed?: number | null
          rescheduled_from_date?: string | null
          rescheduled_from_entry_id?: string | null
          rescheduled_to_date?: string | null
          scheduled_date: string
          start_time?: string | null
          stone_invoice_amount?: number | null
          stone_invoice_number?: string | null
          stone_notes?: string | null
          stone_supplier_id?: string | null
          stone_tons_billed?: number | null
          stone_type_id?: string | null
          sub_invoice_amount?: number | null
          sub_invoice_number?: string | null
          sub_will_invoice?: boolean
          supplier_id?: string | null
          to_be_invoiced?: boolean
          updated_at?: string
        }
        Update: {
          additive_1_percent_he?: boolean
          additive_2_percent_he?: boolean
          additive_hot_water?: boolean
          cancellation_reason?: string | null
          concrete_mix_id?: string | null
          concrete_notes?: string | null
          created_at?: string
          created_by?: string | null
          crew_hours?: number | null
          crew_id?: string | null
          crew_labor_cost_override?: number | null
          crew_notes?: string | null
          crew_yards_poured?: number | null
          deleted?: boolean
          deleted_at?: string | null
          deleted_by?: string | null
          did_not_work?: boolean
          display_order?: number
          id?: string
          inspection_amount?: number | null
          inspection_invoice_number?: string | null
          inspection_no_charge?: boolean
          inspection_notes?: string | null
          inspection_type_id?: string | null
          inspector_id?: string | null
          invoice_complete?: boolean
          invoice_number?: string | null
          is_cancelled?: boolean
          not_working_reason?: string | null
          notes?: string | null
          order_number?: string | null
          order_status?: string | null
          organization_id?: string
          phase_id?: string | null
          project_id?: string | null
          pump_invoice_amount?: number | null
          pump_invoice_number?: string | null
          pump_notes?: string | null
          pump_vendor_id?: string | null
          qty_ordered?: string | null
          ready_mix_invoice_amount?: number | null
          ready_mix_invoice_number?: string | null
          ready_mix_yards_billed?: number | null
          rescheduled_from_date?: string | null
          rescheduled_from_entry_id?: string | null
          rescheduled_to_date?: string | null
          scheduled_date?: string
          start_time?: string | null
          stone_invoice_amount?: number | null
          stone_invoice_number?: string | null
          stone_notes?: string | null
          stone_supplier_id?: string | null
          stone_tons_billed?: number | null
          stone_type_id?: string | null
          sub_invoice_amount?: number | null
          sub_invoice_number?: string | null
          sub_will_invoice?: boolean
          supplier_id?: string | null
          to_be_invoiced?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_entries_concrete_mix_id_fkey"
            columns: ["concrete_mix_id"]
            isOneToOne: false
            referencedRelation: "concrete_mixes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_inspection_type_id_fkey"
            columns: ["inspection_type_id"]
            isOneToOne: false
            referencedRelation: "inspection_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_inspector_id_fkey"
            columns: ["inspector_id"]
            isOneToOne: false
            referencedRelation: "inspectors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_pump_vendor_id_fkey"
            columns: ["pump_vendor_id"]
            isOneToOne: false
            referencedRelation: "pump_vendors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_rescheduled_from_entry_id_fkey"
            columns: ["rescheduled_from_entry_id"]
            isOneToOne: false
            referencedRelation: "schedule_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_stone_supplier_id_fkey"
            columns: ["stone_supplier_id"]
            isOneToOne: false
            referencedRelation: "stone_suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_stone_type_id_fkey"
            columns: ["stone_type_id"]
            isOneToOne: false
            referencedRelation: "stone_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entries_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_entry_stone_lines: {
        Row: {
          created_at: string
          display_order: number
          id: string
          invoice_amount: number | null
          invoice_number: string | null
          notes: string | null
          order_number: string | null
          organization_id: string
          pl_category: string
          qty_ordered: string | null
          schedule_entry_id: string
          stone_type_id: string | null
          supplier_id: string | null
          tons_billed: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          invoice_amount?: number | null
          invoice_number?: string | null
          notes?: string | null
          order_number?: string | null
          organization_id: string
          pl_category?: string
          qty_ordered?: string | null
          schedule_entry_id: string
          stone_type_id?: string | null
          supplier_id?: string | null
          tons_billed?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          invoice_amount?: number | null
          invoice_number?: string | null
          notes?: string | null
          order_number?: string | null
          organization_id?: string
          pl_category?: string
          qty_ordered?: string | null
          schedule_entry_id?: string
          stone_type_id?: string | null
          supplier_id?: string | null
          tons_billed?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_entry_stone_lines_schedule_entry_id_fkey"
            columns: ["schedule_entry_id"]
            isOneToOne: false
            referencedRelation: "schedule_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entry_stone_lines_stone_type_id_fkey"
            columns: ["stone_type_id"]
            isOneToOne: false
            referencedRelation: "stone_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_entry_stone_lines_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "stone_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      stone_suppliers: {
        Row: {
          code: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stone_suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stone_types: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stone_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          code: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      upcoming_work_items: {
        Row: {
          created_at: string
          created_by: string | null
          crew_id: string | null
          description: string
          display_order: number
          entered_in_main_schedule: boolean
          id: string
          organization_id: string
          phase_custom: string | null
          phase_id: string | null
          status: string
          updated_at: string
          updated_by: string | null
          work_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          crew_id?: string | null
          description: string
          display_order?: number
          entered_in_main_schedule?: boolean
          id?: string
          organization_id: string
          phase_custom?: string | null
          phase_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          work_date?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          crew_id?: string | null
          description?: string
          display_order?: number
          entered_in_main_schedule?: boolean
          id?: string
          organization_id?: string
          phase_custom?: string | null
          phase_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
          work_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "upcoming_work_items_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upcoming_work_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upcoming_work_items_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "phases"
            referencedColumns: ["id"]
          },
        ]
      }
      upcoming_work_week_notes: {
        Row: {
          created_at: string
          id: string
          notes: string
          organization_id: string
          updated_at: string
          week_start_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string
          organization_id: string
          updated_at?: string
          week_start_date: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string
          organization_id?: string
          updated_at?: string
          week_start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "upcoming_work_week_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_invite_code: { Args: { p_organization_id: string }; Returns: string }
      get_my_role: { Args: { p_organization_id: string }; Returns: string }
      get_storage_usage: { Args: Record<PropertyKey, never>; Returns: Json }
      get_user_organization_id: { Args: { p_user_id: string }; Returns: string }
      join_organization_by_invite_code: {
        Args: { p_invite_code: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      log_restore_action: {
        Args: {
          p_new_data: Json
          p_old_data: Json
          p_organization_id: string
          p_record_id: string
          p_record_label: string
          p_table_name: string
        }
        Returns: undefined
      }
      lookup_organization_by_invite_code: {
        Args: { p_invite_code: string }
        Returns: string
      }
      save_commission_other_cost: {
        Args: {
          p_amount: number
          p_organization_id: string
          p_project_id: string
        }
        Returns: string
      }
      seed_organization_defaults: {
        Args: { p_organization_id: string }
        Returns: undefined
      }
      user_belongs_to_organization: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
      user_has_manage_access: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
      user_has_organization_access: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
      user_is_org_owner: {
        Args: { p_organization_id: string; p_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
