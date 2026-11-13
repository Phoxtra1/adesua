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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      account_attempt_limits: {
        Row: {
          attempts: number
          key: string
          started_at: string
        }
        Insert: {
          attempts?: number
          key: string
          started_at?: string
        }
        Update: {
          attempts?: number
          key?: string
          started_at?: string
        }
        Relationships: []
      }
      account_tombstones: {
        Row: {
          adesua_id: string
          deleted_at: string
        }
        Insert: {
          adesua_id: string
          deleted_at?: string
        }
        Update: {
          adesua_id?: string
          deleted_at?: string
        }
        Relationships: []
      }
      active_sessions: {
        Row: {
          device: string
          last_seen: string
          session_id: string
          user_id: string
        }
        Insert: {
          device?: string
          last_seen?: string
          session_id: string
          user_id: string
        }
        Update: {
          device?: string
          last_seen?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_submissions: {
        Row: {
          activity_type: string
          book_id: string | null
          case_incident: string
          category: string
          category_label: string
          created_at: string
          evaluation: string
          id: string
          level: string
          response: string
          score: number | null
          topic: string
          user_id: string
        }
        Insert: {
          activity_type: string
          book_id?: string | null
          case_incident?: string
          category?: string
          category_label?: string
          created_at?: string
          evaluation?: string
          id?: string
          level?: string
          response?: string
          score?: number | null
          topic?: string
          user_id: string
        }
        Update: {
          activity_type?: string
          book_id?: string | null
          case_incident?: string
          category?: string
          category_label?: string
          created_at?: string
          evaluation?: string
          id?: string
          level?: string
          response?: string
          score?: number | null
          topic?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_submissions_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string | null
          id: string
          institution_id: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["announcement_status"]
          title: string
          updated_at: string
        }
        Insert: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["announcement_status"]
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["announcement_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          answers: Json
          completed_at: string
          id: string
          score: number
          section: string
          total: number
          user_id: string
        }
        Insert: {
          answers?: Json
          completed_at?: string
          id?: string
          score?: number
          section: string
          total?: number
          user_id: string
        }
        Update: {
          answers?: Json
          completed_at?: string
          id?: string
          score?: number
          section?: string
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: Json
          target: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          access: Database["public"]["Enums"]["access_tier"]
          author: string
          category: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          custom_apply_solve: string | null
          custom_leadership_scenario: string | null
          custom_reflection: string | null
          description: string
          dipa_notes: string | null
          external_url: string | null
          file_path: string | null
          id: string
          kind: Database["public"]["Enums"]["content_kind"]
          lesson_source: Json | null
          lessons: Json
          level: string
          manifest: Json | null
          objectives: string | null
          price: number | null
          raw_content: string
          source_sections: Json | null
          status: Database["public"]["Enums"]["content_status"]
          subject_tag: string | null
          title: string
          updated_at: string
          versions: Json
        }
        Insert: {
          access?: Database["public"]["Enums"]["access_tier"]
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_apply_solve?: string | null
          custom_leadership_scenario?: string | null
          custom_reflection?: string | null
          description?: string
          dipa_notes?: string | null
          external_url?: string | null
          file_path?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["content_kind"]
          lesson_source?: Json | null
          lessons?: Json
          level?: string
          manifest?: Json | null
          objectives?: string | null
          price?: number | null
          raw_content?: string
          source_sections?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          subject_tag?: string | null
          title: string
          updated_at?: string
          versions?: Json
        }
        Update: {
          access?: Database["public"]["Enums"]["access_tier"]
          author?: string
          category?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_apply_solve?: string | null
          custom_leadership_scenario?: string | null
          custom_reflection?: string | null
          description?: string
          dipa_notes?: string | null
          external_url?: string | null
          file_path?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["content_kind"]
          lesson_source?: Json | null
          lessons?: Json
          level?: string
          manifest?: Json | null
          objectives?: string | null
          price?: number | null
          raw_content?: string
          source_sections?: Json | null
          status?: Database["public"]["Enums"]["content_status"]
          subject_tag?: string | null
          title?: string
          updated_at?: string
          versions?: Json
        }
        Relationships: []
      }
      careers: {
        Row: {
          apprenticeships: string
          benefits: string
          category: string | null
          challenges: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          custom_think_deeper: string | null
          description: string
          focus_programs: string
          id: string
          income: string
          jurisdictions: string
          name: string
          opportunities: string
          part_time: string
          published: boolean
          risks: string
          training: string
          updated_at: string
        }
        Insert: {
          apprenticeships?: string
          benefits?: string
          category?: string | null
          challenges?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_think_deeper?: string | null
          description?: string
          focus_programs?: string
          id?: string
          income?: string
          jurisdictions?: string
          name: string
          opportunities?: string
          part_time?: string
          published?: boolean
          risks?: string
          training?: string
          updated_at?: string
        }
        Update: {
          apprenticeships?: string
          benefits?: string
          category?: string | null
          challenges?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_think_deeper?: string | null
          description?: string
          focus_programs?: string
          id?: string
          income?: string
          jurisdictions?: string
          name?: string
          opportunities?: string
          part_time?: string
          published?: boolean
          risks?: string
          training?: string
          updated_at?: string
        }
        Relationships: []
      }
      dipa_messages: {
        Row: {
          book_id: string | null
          content: string
          created_at: string
          id: string
          role: string
          thread_id: string
          user_id: string
        }
        Insert: {
          book_id?: string | null
          content: string
          created_at?: string
          id?: string
          role: string
          thread_id?: string
          user_id: string
        }
        Update: {
          book_id?: string | null
          content?: string
          created_at?: string
          id?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dipa_messages_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_assignments: {
        Row: {
          book_id: string | null
          cohort_id: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          id: string
          institution_id: string
          instructions: string
          title: string
        }
        Insert: {
          book_id?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          id?: string
          institution_id: string
          instructions?: string
          title: string
        }
        Update: {
          book_id?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          id?: string
          institution_id?: string
          instructions?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_assignments_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_assignments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "institution_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_assignments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_campuses: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          location: string | null
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          location?: string | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          location?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_campuses_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_cohorts: {
        Row: {
          academic_year: string | null
          created_at: string
          department_id: string | null
          id: string
          institution_id: string
          name: string
        }
        Insert: {
          academic_year?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id: string
          name: string
        }
        Update: {
          academic_year?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_cohorts_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "institution_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_cohorts_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_departments: {
        Row: {
          campus_id: string | null
          created_at: string
          id: string
          institution_id: string
          name: string
        }
        Insert: {
          campus_id?: string | null
          created_at?: string
          id?: string
          institution_id: string
          name: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          id?: string
          institution_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_departments_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "institution_campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_departments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_invitations: {
        Row: {
          accepted_at: string | null
          cohort_id: string | null
          created_at: string
          created_by: string | null
          email: string
          expires_at: string
          id: string
          institution_id: string
          role: Database["public"]["Enums"]["institution_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          email: string
          expires_at?: string
          id?: string
          institution_id: string
          role?: Database["public"]["Enums"]["institution_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          expires_at?: string
          id?: string
          institution_id?: string
          role?: Database["public"]["Enums"]["institution_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_invitations_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "institution_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_invitations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_members: {
        Row: {
          campus_id: string | null
          cohort_id: string | null
          created_at: string
          department_id: string | null
          id: string
          institution_id: string
          role: Database["public"]["Enums"]["institution_role"]
          status: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Insert: {
          campus_id?: string | null
          cohort_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id: string
          role?: Database["public"]["Enums"]["institution_role"]
          status?: Database["public"]["Enums"]["user_status"]
          user_id: string
        }
        Update: {
          campus_id?: string | null
          cohort_id?: string | null
          created_at?: string
          department_id?: string | null
          id?: string
          institution_id?: string
          role?: Database["public"]["Enums"]["institution_role"]
          status?: Database["public"]["Enums"]["user_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_member_campus"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "institution_campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_member_cohort"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "institution_cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_member_department"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "institution_departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_members_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          address: string | null
          ai_config: Json
          brand_primary: string | null
          brand_secondary: string | null
          contact_email: string | null
          contact_phone: string | null
          country: string | null
          created_at: string
          created_by: string | null
          id: string
          institution_id: string | null
          license_expires_at: string | null
          license_seats: number
          logo_url: string | null
          name: string
          plan: Database["public"]["Enums"]["plan_tier"]
          region: string | null
          status: Database["public"]["Enums"]["institution_status"]
          type: Database["public"]["Enums"]["institution_type"]
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          ai_config?: Json
          brand_primary?: string | null
          brand_secondary?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          license_expires_at?: string | null
          license_seats?: number
          logo_url?: string | null
          name: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          region?: string | null
          status?: Database["public"]["Enums"]["institution_status"]
          type?: Database["public"]["Enums"]["institution_type"]
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          ai_config?: Json
          brand_primary?: string | null
          brand_secondary?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          institution_id?: string | null
          license_expires_at?: string | null
          license_seats?: number
          logo_url?: string | null
          name?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          region?: string | null
          status?: Database["public"]["Enums"]["institution_status"]
          type?: Database["public"]["Enums"]["institution_type"]
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      lesson_source: {
        Row: {
          course_id: string | null
          created_at: string
          id: string
          source_character_count: number
          source_content: string
        }
        Insert: {
          course_id?: string | null
          created_at?: string
          id?: string
          source_character_count?: number
          source_content: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          id?: string
          source_character_count?: number
          source_content?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_source_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          from_user_id: string | null
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          needs_response: boolean
          read: boolean
          response: Json | null
          title: string
          to_admin: boolean
          user_id: string | null
        }
        Insert: {
          body?: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          needs_response?: boolean
          read?: boolean
          response?: Json | null
          title: string
          to_admin?: boolean
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          from_user_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          needs_response?: boolean
          read?: boolean
          response?: Json | null
          title?: string
          to_admin?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          career_relevance: string
          category: string
          contact_email: string | null
          contact_page: string | null
          country: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          date_discovered: string | null
          deadline: string | null
          description: string
          duration: string
          eligibility: string
          funding: string
          id: string
          last_verified_date: string | null
          location: string
          location_mode: string
          name: string
          official_application_url: string | null
          official_website: string | null
          provider: string
          published: boolean
          required_skills: string
          requirements: string
          source_url: string | null
          status: string
          updated_at: string
        }
        Insert: {
          career_relevance?: string
          category?: string
          contact_email?: string | null
          contact_page?: string | null
          country?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          date_discovered?: string | null
          deadline?: string | null
          description?: string
          duration?: string
          eligibility?: string
          funding?: string
          id?: string
          last_verified_date?: string | null
          location?: string
          location_mode?: string
          name: string
          official_application_url?: string | null
          official_website?: string | null
          provider?: string
          published?: boolean
          required_skills?: string
          requirements?: string
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          career_relevance?: string
          category?: string
          contact_email?: string | null
          contact_page?: string | null
          country?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          date_discovered?: string | null
          deadline?: string | null
          description?: string
          duration?: string
          eligibility?: string
          funding?: string
          id?: string
          last_verified_date?: string | null
          location?: string
          location_mode?: string
          name?: string
          official_application_url?: string | null
          official_website?: string | null
          provider?: string
          published?: boolean
          required_skills?: string
          requirements?: string
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_local: number
          amount_usd: number
          country: string | null
          created_at: string
          currency: string
          fx_rate: number
          id: string
          item_id: string | null
          item_title: string | null
          item_type: string | null
          plan: Database["public"]["Enums"]["plan_tier"] | null
          provider: string
          purchase_type: string
          raw: Json
          reference: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_local: number
          amount_usd: number
          country?: string | null
          created_at?: string
          currency: string
          fx_rate?: number
          id?: string
          item_id?: string | null
          item_title?: string | null
          item_type?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"] | null
          provider?: string
          purchase_type?: string
          raw?: Json
          reference: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_local?: number
          amount_usd?: number
          country?: string | null
          created_at?: string
          currency?: string
          fx_rate?: number
          id?: string
          item_id?: string | null
          item_title?: string | null
          item_type?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"] | null
          provider?: string
          purchase_type?: string
          raw?: Json
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paystack_webhook_events: {
        Row: {
          amount_local: number | null
          created_at: string
          currency: string | null
          event_type: string
          id: string
          outcome: string
          payload: Json
          payment_status: string
          plan: string | null
          reference: string
          signature_valid: boolean
          subscription_updated: boolean
          user_id: string | null
        }
        Insert: {
          amount_local?: number | null
          created_at?: string
          currency?: string | null
          event_type?: string
          id?: string
          outcome?: string
          payload?: Json
          payment_status?: string
          plan?: string | null
          reference?: string
          signature_valid?: boolean
          subscription_updated?: boolean
          user_id?: string | null
        }
        Update: {
          amount_local?: number | null
          created_at?: string
          currency?: string | null
          event_type?: string
          id?: string
          outcome?: string
          payload?: Json
          payment_status?: string
          plan?: string | null
          reference?: string
          signature_valid?: boolean
          subscription_updated?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          demo_video_enabled: boolean
          demo_video_provider: string | null
          demo_video_title: string | null
          demo_video_url: string | null
          dipa_enabled: boolean
          id: boolean
          payments_enabled: boolean
          platform_name: string
          pwa_prompt: boolean
          support_email: string
          test_mode: boolean
          updated_at: string
        }
        Insert: {
          demo_video_enabled?: boolean
          demo_video_provider?: string | null
          demo_video_title?: string | null
          demo_video_url?: string | null
          dipa_enabled?: boolean
          id?: boolean
          payments_enabled?: boolean
          platform_name?: string
          pwa_prompt?: boolean
          support_email?: string
          test_mode?: boolean
          updated_at?: string
        }
        Update: {
          demo_video_enabled?: boolean
          demo_video_provider?: string | null
          demo_video_title?: string | null
          demo_video_url?: string | null
          dipa_enabled?: boolean
          id?: boolean
          payments_enabled?: boolean
          platform_name?: string
          pwa_prompt?: boolean
          support_email?: string
          test_mode?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      portfolio_items: {
        Row: {
          created_at: string
          description: string
          file_path: string | null
          id: string
          kind: string
          link: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string
          file_path?: string | null
          id?: string
          kind?: string
          link?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          file_path?: string | null
          id?: string
          kind?: string
          link?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      processing_manifests: {
        Row: {
          completed_at: string | null
          completed_sections: number
          failed_sections: number
          generated_character_count: number
          id: string
          pending_sections: number
          processing_status: string
          source_character_count: number
          source_id: string | null
          started_at: string
          total_sections: number
        }
        Insert: {
          completed_at?: string | null
          completed_sections?: number
          failed_sections?: number
          generated_character_count?: number
          id?: string
          pending_sections?: number
          processing_status?: string
          source_character_count?: number
          source_id?: string | null
          started_at?: string
          total_sections?: number
        }
        Update: {
          completed_at?: string | null
          completed_sections?: number
          failed_sections?: number
          generated_character_count?: number
          id?: string
          pending_sections?: number
          processing_status?: string
          source_character_count?: number
          source_id?: string | null
          started_at?: string
          total_sections?: number
        }
        Relationships: [
          {
            foreignKeyName: "processing_manifests_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lesson_source"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          adesua_id: string
          bio: string | null
          career_interests: string[]
          created_at: string
          device_registration_id: string | null
          email: string | null
          goals: string[]
          id: string
          institution_name: string
          language: string
          last_seen: string
          level: Database["public"]["Enums"]["learning_level"]
          name: string
          online: boolean
          photo_url: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          recovery_code: string | null
          skills: string[]
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"]
          adesua_id: string
          bio?: string | null
          career_interests?: string[]
          created_at?: string
          device_registration_id?: string | null
          email?: string | null
          goals?: string[]
          id: string
          institution_name?: string
          language?: string
          last_seen?: string
          level?: Database["public"]["Enums"]["learning_level"]
          name?: string
          online?: boolean
          photo_url?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          recovery_code?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          adesua_id?: string
          bio?: string | null
          career_interests?: string[]
          created_at?: string
          device_registration_id?: string | null
          email?: string | null
          goals?: string[]
          id?: string
          institution_name?: string
          language?: string
          last_seen?: string
          level?: Database["public"]["Enums"]["learning_level"]
          name?: string
          online?: boolean
          photo_url?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          recovery_code?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
        }
        Relationships: []
      }
      progress: {
        Row: {
          achievements: string[]
          answers: Json
          completed_lessons: number
          last_active_date: string | null
          reading: Json
          streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          achievements?: string[]
          answers?: Json
          completed_lessons?: number
          last_active_date?: string | null
          reading?: Json
          streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          achievements?: string[]
          answers?: Json
          completed_lessons?: number
          last_active_date?: string | null
          reading?: Json
          streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          data: Json
          deleted_at: string | null
          id: string
          updated_at: string
        }
        Insert: {
          data?: Json
          deleted_at?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          data?: Json
          deleted_at?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          commission_rate: number
          currency: string
          id: string
          learner_id: string
          payment_date: string
          payment_reference: string
          qualifying_amount: number
          referrer_id: string | null
          settled_at: string | null
          status: string
          subscription_plan: string
        }
        Insert: {
          commission_amount: number
          commission_rate?: number
          currency?: string
          id?: string
          learner_id: string
          payment_date?: string
          payment_reference: string
          qualifying_amount: number
          referrer_id?: string | null
          settled_at?: string | null
          status?: string
          subscription_plan: string
        }
        Update: {
          commission_amount?: number
          commission_rate?: number
          currency?: string
          id?: string
          learner_id?: string
          payment_date?: string
          payment_reference?: string
          qualifying_amount?: number
          referrer_id?: string | null
          settled_at?: string | null
          status?: string
          subscription_plan?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_withdrawals: {
        Row: {
          account_name: string
          account_number: string
          amount: number
          bank_or_network_name: string
          completed_at: string | null
          currency: string
          failure_reason: string | null
          id: string
          payout_type: string
          paystack_recipient_code: string
          paystack_transfer_code: string | null
          referrer_id: string | null
          requested_at: string
          status: string
          withdrawal_reference: string
        }
        Insert: {
          account_name: string
          account_number: string
          amount: number
          bank_or_network_name: string
          completed_at?: string | null
          currency?: string
          failure_reason?: string | null
          id?: string
          payout_type: string
          paystack_recipient_code: string
          paystack_transfer_code?: string | null
          referrer_id?: string | null
          requested_at?: string
          status?: string
          withdrawal_reference: string
        }
        Update: {
          account_name?: string
          account_number?: string
          amount?: number
          bank_or_network_name?: string
          completed_at?: string | null
          currency?: string
          failure_reason?: string | null
          id?: string
          payout_type?: string
          paystack_recipient_code?: string
          paystack_transfer_code?: string | null
          referrer_id?: string | null
          requested_at?: string
          status?: string
          withdrawal_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_withdrawals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          learner_id: string
          referral_code_used: string
          referrer_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          learner_id: string
          referral_code_used: string
          referrer_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          learner_id?: string
          referral_code_used?: string
          referrer_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      referrer_payout_details: {
        Row: {
          account_name: string
          account_number: string
          bank_or_network_code: string
          bank_or_network_name: string
          created_at: string
          id: string
          is_verified: boolean
          payout_type: string
          paystack_recipient_code: string
          referrer_id: string | null
          updated_at: string
        }
        Insert: {
          account_name: string
          account_number: string
          bank_or_network_code: string
          bank_or_network_name: string
          created_at?: string
          id?: string
          is_verified?: boolean
          payout_type: string
          paystack_recipient_code: string
          referrer_id?: string | null
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_or_network_code?: string
          bank_or_network_name?: string
          created_at?: string
          id?: string
          is_verified?: boolean
          payout_type?: string
          paystack_recipient_code?: string
          referrer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrer_payout_details_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: true
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      referrers: {
        Row: {
          available_balance: number
          created_at: string
          full_name: string
          id: string
          passkey_credential_id: string | null
          passkey_public_key: string | null
          password_hash: string
          pending_balance: number
          phone_number: string
          referral_code: string
          referral_link: string
          reserved_balance: number
          status: string
          total_earned: number
          total_paid_out: number
          user_id: string | null
        }
        Insert: {
          available_balance?: number
          created_at?: string
          full_name: string
          id?: string
          passkey_credential_id?: string | null
          passkey_public_key?: string | null
          password_hash?: string
          pending_balance?: number
          phone_number: string
          referral_code: string
          referral_link: string
          reserved_balance?: number
          status?: string
          total_earned?: number
          total_paid_out?: number
          user_id?: string | null
        }
        Update: {
          available_balance?: number
          created_at?: string
          full_name?: string
          id?: string
          passkey_credential_id?: string | null
          passkey_public_key?: string | null
          password_hash?: string
          pending_balance?: number
          phone_number?: string
          referral_code?: string
          referral_link?: string
          reserved_balance?: number
          status?: string
          total_earned?: number
          total_paid_out?: number
          user_id?: string | null
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      scholarships: {
        Row: {
          category: string
          closing_at: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string
          duration: string
          eligibility: string
          funding: string
          id: string
          location: string
          name: string
          opening_at: string | null
          programs_covered: string
          published: boolean
          updated_at: string
          website: string
        }
        Insert: {
          category?: string
          closing_at?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          duration?: string
          eligibility?: string
          funding?: string
          id?: string
          location?: string
          name: string
          opening_at?: string | null
          programs_covered?: string
          published?: boolean
          updated_at?: string
          website?: string
        }
        Update: {
          category?: string
          closing_at?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          duration?: string
          eligibility?: string
          funding?: string
          id?: string
          location?: string
          name?: string
          opening_at?: string | null
          programs_covered?: string
          published?: boolean
          updated_at?: string
          website?: string
        }
        Relationships: []
      }
      schools: {
        Row: {
          category: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string
          fees: string
          id: string
          location: string
          name: string
          programs: string
          published: boolean
          requirements: string
          updated_at: string
          website: string
        }
        Insert: {
          category?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          fees?: string
          id?: string
          location?: string
          name: string
          programs?: string
          published?: boolean
          requirements?: string
          updated_at?: string
          website?: string
        }
        Update: {
          category?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          fees?: string
          id?: string
          location?: string
          name?: string
          programs?: string
          published?: boolean
          requirements?: string
          updated_at?: string
          website?: string
        }
        Relationships: []
      }
      source_sections: {
        Row: {
          chapter_number: number
          error_message: string | null
          generated_lesson_id: string | null
          id: string
          lesson_number: number
          processed_at: string | null
          processing_status: string
          source_content: string
          source_id: string | null
        }
        Insert: {
          chapter_number?: number
          error_message?: string | null
          generated_lesson_id?: string | null
          id?: string
          lesson_number?: number
          processed_at?: string | null
          processing_status?: string
          source_content: string
          source_id?: string | null
        }
        Update: {
          chapter_number?: number
          error_message?: string | null
          generated_lesson_id?: string | null
          id?: string
          lesson_number?: number
          processed_at?: string | null
          processing_status?: string
          source_content?: string
          source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "source_sections_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "lesson_source"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          id: string
          institution_id: string | null
          period_end: string | null
          period_start: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          provider: string | null
          provider_ref: string | null
          seats: number
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          institution_id?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          provider?: string | null
          provider_ref?: string | null
          seats?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string | null
          period_end?: string | null
          period_start?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          provider?: string | null
          provider_ref?: string | null
          seats?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_feedback: {
        Row: {
          admin_notes: string | null
          category: string
          created_at: string
          id: string
          message: string
          status: string
          subject: string
          user_email: string | null
          user_id: string | null
          user_institution: string | null
          user_level: string | null
          user_name: string | null
        }
        Insert: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          id: string
          message?: string
          status?: string
          subject?: string
          user_email?: string | null
          user_id?: string | null
          user_institution?: string | null
          user_level?: string | null
          user_name?: string | null
        }
        Update: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          id?: string
          message?: string
          status?: string
          subject?: string
          user_email?: string | null
          user_id?: string | null
          user_institution?: string | null
          user_level?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_docs: {
        Row: {
          file_name: string
          file_path: string
          id: string
          uploaded_at: string
          user_id: string
        }
        Insert: {
          file_name?: string
          file_path: string
          id?: string
          uploaded_at?: string
          user_id: string
        }
        Update: {
          file_name?: string
          file_path?: string
          id?: string
          uploaded_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_institution_invitation: { Args: { _token: string }; Returns: Json }
      admin_metrics: { Args: never; Returns: Json }
      consume_account_attempt: { Args: { _key: string }; Returns: boolean }
      generate_adesua_id: { Args: never; Returns: string }
      generate_institution_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      institution_license_state: {
        Args: { _institution_id: string }
        Returns: Json
      }
      institution_seat_usage: {
        Args: { _institution_id: string }
        Returns: number
      }
      is_admin: { Args: never; Returns: boolean }
      is_approved: { Args: never; Returns: boolean }
      is_institution_admin: {
        Args: { _institution_id: string }
        Returns: boolean
      }
      is_institution_member: {
        Args: { _institution_id: string }
        Returns: boolean
      }
      record_promotion_redemption: { Args: { _id: string }; Returns: undefined }
      remove_institution_member: {
        Args: { _member_id: string }
        Returns: undefined
      }
      request_user_info: {
        Args: { _message: string; _user_id: string }
        Returns: string
      }
      respond_to_request: {
        Args: { _docs?: Json; _message: string; _notification_id: string }
        Returns: undefined
      }
      set_institution_license: {
        Args: {
          _expires_at?: string
          _institution_id: string
          _plan?: Database["public"]["Enums"]["plan_tier"]
          _seats?: number
          _status?: Database["public"]["Enums"]["institution_status"]
        }
        Returns: Json
      }
      set_institution_member: {
        Args: {
          _campus_id?: string
          _cohort_id?: string
          _department_id?: string
          _member_id: string
          _role?: Database["public"]["Enums"]["institution_role"]
          _status?: Database["public"]["Enums"]["user_status"]
        }
        Returns: Json
      }
      set_user_role: {
        Args: {
          _grant?: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      set_user_status: {
        Args: {
          _note?: string
          _status: Database["public"]["Enums"]["user_status"]
          _user_id: string
        }
        Returns: undefined
      }
      touch_progress: { Args: never; Returns: Json }
      write_audit: {
        Args: { _action: string; _metadata?: Json; _target: string }
        Returns: undefined
      }
    }
    Enums: {
      access_tier: "free" | "basic" | "growth" | "pro" | "one_time" | "external"
      account_type: "individual" | "institution" | "admin"
      announcement_status: "draft" | "published" | "scheduled"
      app_role: "admin" | "moderator" | "user"
      content_kind: "adesua" | "third_party" | "external"
      content_status:
        | "draft"
        | "pending_review"
        | "approved"
        | "rejected"
        | "published"
        | "archived"
      institution_role:
        | "institution_admin"
        | "institution_staff"
        | "institution_learner"
      institution_status: "pending" | "approved" | "suspended" | "rejected"
      institution_type:
        | "school"
        | "college"
        | "university"
        | "tvet"
        | "apprenticeship"
        | "government_agency"
        | "ngo"
        | "corporate"
      learning_level: "JHS" | "SHS" | "Tertiary" | "Professional"
      notification_kind:
        | "system"
        | "verification"
        | "announcement"
        | "reply"
        | "assignment"
      plan_tier: "none" | "basic" | "growth" | "pro"
      user_status:
        | "pending"
        | "info_requested"
        | "approved"
        | "rejected"
        | "suspended"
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
    Enums: {
      access_tier: ["free", "basic", "growth", "pro", "one_time", "external"],
      account_type: ["individual", "institution", "admin"],
      announcement_status: ["draft", "published", "scheduled"],
      app_role: ["admin", "moderator", "user"],
      content_kind: ["adesua", "third_party", "external"],
      content_status: [
        "draft",
        "pending_review",
        "approved",
        "rejected",
        "published",
        "archived",
      ],
      institution_role: [
        "institution_admin",
        "institution_staff",
        "institution_learner",
      ],
      institution_status: ["pending", "approved", "suspended", "rejected"],
      institution_type: [
        "school",
        "college",
        "university",
        "tvet",
        "apprenticeship",
        "government_agency",
        "ngo",
        "corporate",
      ],
      learning_level: ["JHS", "SHS", "Tertiary", "Professional"],
      notification_kind: [
        "system",
        "verification",
        "announcement",
        "reply",
        "assignment",
      ],
      plan_tier: ["none", "basic", "growth", "pro"],
      user_status: [
        "pending",
        "info_requested",
        "approved",
        "rejected",
        "suspended",
      ],
    },
  },
} as const
