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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          audience: string
          author_id: string | null
          body: string
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          is_demo: boolean
          priority: string
          published_at: string | null
          rejection_reason: string | null
          reviewer_id: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          audience?: string
          author_id?: string | null
          body: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_demo?: boolean
          priority?: string
          published_at?: string | null
          rejection_reason?: string | null
          reviewer_id?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          author_id?: string | null
          body?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_demo?: boolean
          priority?: string
          published_at?: string | null
          rejection_reason?: string | null
          reviewer_id?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json
          summary: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json
          summary: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json
          summary?: string
        }
        Relationships: []
      }
      business_listings: {
        Row: {
          additional_notes: string | null
          availability: string
          booking_required: boolean
          business_id: string
          category: string | null
          created_at: string
          delivery_note: string | null
          description: string | null
          duration_estimate: string | null
          fulfillment_options: string[]
          id: string
          images: string[]
          is_demo: boolean
          item_condition: string | null
          listing_type: string
          owner_id: string
          payment_methods: string[]
          price_ngn: number | null
          price_on_request: boolean
          pricing_unit: string
          service_location_mode: string | null
          service_schedule: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          additional_notes?: string | null
          availability?: string
          booking_required?: boolean
          business_id: string
          category?: string | null
          created_at?: string
          delivery_note?: string | null
          description?: string | null
          duration_estimate?: string | null
          fulfillment_options?: string[]
          id?: string
          images?: string[]
          is_demo?: boolean
          item_condition?: string | null
          listing_type?: string
          owner_id: string
          payment_methods?: string[]
          price_ngn?: number | null
          price_on_request?: boolean
          pricing_unit?: string
          service_location_mode?: string | null
          service_schedule?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          additional_notes?: string | null
          availability?: string
          booking_required?: boolean
          business_id?: string
          category?: string | null
          created_at?: string
          delivery_note?: string | null
          description?: string | null
          duration_estimate?: string | null
          fulfillment_options?: string[]
          id?: string
          images?: string[]
          is_demo?: boolean
          item_condition?: string | null
          listing_type?: string
          owner_id?: string
          payment_methods?: string[]
          price_ngn?: number | null
          price_on_request?: boolean
          pricing_unit?: string
          service_location_mode?: string | null
          service_schedule?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_listings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_reviews: {
        Row: {
          business_id: string
          comment: string
          created_at: string
          id: string
          moderated_by: string | null
          moderation_note: string | null
          rating: number
          reviewer_id: string
          status: string
        }
        Insert: {
          business_id: string
          comment: string
          created_at?: string
          id?: string
          moderated_by?: string | null
          moderation_note?: string | null
          rating: number
          reviewer_id: string
          status?: string
        }
        Update: {
          business_id?: string
          comment?: string
          created_at?: string
          id?: string
          moderated_by?: string | null
          moderation_note?: string | null
          rating?: number
          reviewer_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          category: string
          contact_consent_given: boolean
          cover_url: string | null
          created_at: string
          description: string
          id: string
          is_demo: boolean
          is_featured: boolean
          logo_url: string | null
          name: string
          opening_hours: string | null
          owner_id: string
          public_email: string | null
          public_phone: string | null
          public_whatsapp: string | null
          published_at: string | null
          reviewed_by: string | null
          service_area: string | null
          slug: string
          social_links: Json
          status: string
          suspension_reason: string | null
          updated_at: string
          website_url: string | null
        }
        Insert: {
          category: string
          contact_consent_given?: boolean
          cover_url?: string | null
          created_at?: string
          description: string
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          logo_url?: string | null
          name: string
          opening_hours?: string | null
          owner_id: string
          public_email?: string | null
          public_phone?: string | null
          public_whatsapp?: string | null
          published_at?: string | null
          reviewed_by?: string | null
          service_area?: string | null
          slug: string
          social_links?: Json
          status?: string
          suspension_reason?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          category?: string
          contact_consent_given?: boolean
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          logo_url?: string | null
          name?: string
          opening_hours?: string | null
          owner_id?: string
          public_email?: string | null
          public_phone?: string | null
          public_whatsapp?: string | null
          published_at?: string | null
          reviewed_by?: string | null
          service_area?: string | null
          slug?: string
          social_links?: Json
          status?: string
          suspension_reason?: string | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      committee_members: {
        Row: {
          committee_id: string
          decided_at: string | null
          decided_by: string | null
          id: string
          requested_at: string
          role_in_committee: string
          status: string
          user_id: string
        }
        Insert: {
          committee_id: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          requested_at?: string
          role_in_committee?: string
          status?: string
          user_id: string
        }
        Update: {
          committee_id?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          requested_at?: string
          role_in_committee?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "committee_members_committee_id_fkey"
            columns: ["committee_id"]
            isOneToOne: false
            referencedRelation: "committees"
            referencedColumns: ["id"]
          },
        ]
      }
      committees: {
        Row: {
          created_at: string
          head_user_id: string | null
          id: string
          mandate: string | null
          name: string
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          head_user_id?: string | null
          id?: string
          mandate?: string | null
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          head_user_id?: string | null
          id?: string
          mandate?: string | null
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      constitution_amendments: {
        Row: {
          adopted_date: string | null
          affected_articles: string | null
          approved_by: string | null
          created_at: string
          id: string
          summary: string
          title: string
          version_id: string
        }
        Insert: {
          adopted_date?: string | null
          affected_articles?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          summary: string
          title: string
          version_id: string
        }
        Update: {
          adopted_date?: string | null
          affected_articles?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          summary?: string
          title?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "constitution_amendments_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "constitution_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      constitution_articles: {
        Row: {
          article_number: string
          body: string
          created_at: string
          id: string
          slug: string
          sort_order: number
          title: string
          version_id: string
        }
        Insert: {
          article_number: string
          body: string
          created_at?: string
          id?: string
          slug: string
          sort_order?: number
          title: string
          version_id: string
        }
        Update: {
          article_number?: string
          body?: string
          created_at?: string
          id?: string
          slug?: string
          sort_order?: number
          title?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "constitution_articles_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "constitution_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      constitution_versions: {
        Row: {
          approved_by: string | null
          author_id: string | null
          created_at: string
          effective_date: string | null
          id: string
          is_demo: boolean
          is_immutable: boolean
          pdf_path: string | null
          preamble: string | null
          published_at: string | null
          status: string
          title: string
          updated_at: string
          version_label: string
        }
        Insert: {
          approved_by?: string | null
          author_id?: string | null
          created_at?: string
          effective_date?: string | null
          id?: string
          is_demo?: boolean
          is_immutable?: boolean
          pdf_path?: string | null
          preamble?: string | null
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
          version_label: string
        }
        Update: {
          approved_by?: string | null
          author_id?: string | null
          created_at?: string
          effective_date?: string | null
          id?: string
          is_demo?: boolean
          is_immutable?: boolean
          pdf_path?: string | null
          preamble?: string | null
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          version_label?: string
        }
        Relationships: []
      }
      document_versions: {
        Row: {
          content_markdown: string | null
          created_at: string
          document_id: string
          file_path: string | null
          id: string
          uploaded_by: string | null
          version_number: number
        }
        Insert: {
          content_markdown?: string | null
          created_at?: string
          document_id: string
          file_path?: string | null
          id?: string
          uploaded_by?: string | null
          version_number?: number
        }
        Update: {
          content_markdown?: string | null
          created_at?: string
          document_id?: string
          file_path?: string | null
          id?: string
          uploaded_by?: string | null
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          approval_status: string
          author_id: string | null
          created_at: string
          doc_type: string
          id: string
          meeting_date: string | null
          published_at: string | null
          slug: string
          title: string
          updated_at: string
          visibility: string
        }
        Insert: {
          approval_status?: string
          author_id?: string | null
          created_at?: string
          doc_type: string
          id?: string
          meeting_date?: string | null
          published_at?: string | null
          slug: string
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          approval_status?: string
          author_id?: string | null
          created_at?: string
          doc_type?: string
          id?: string
          meeting_date?: string | null
          published_at?: string | null
          slug?: string
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      dues_schedules: {
        Row: {
          amount_ngn: number
          approval_reference: string | null
          created_at: string
          created_by: string | null
          currency: string
          due_date: string | null
          id: string
          is_active: boolean
          kind: string
          title: string
        }
        Insert: {
          amount_ngn: number
          approval_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          is_active?: boolean
          kind: string
          title: string
        }
        Update: {
          amount_ngn?: number
          approval_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          title?: string
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          assigned_to: string | null
          category: string
          consent_given: boolean
          created_at: string
          id: string
          ip_hash: string | null
          is_sensitive: boolean | null
          message: string
          reference_number: string
          sender_contact: string
          sender_name: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          assigned_to?: string | null
          category: string
          consent_given: boolean
          created_at?: string
          id?: string
          ip_hash?: string | null
          is_sensitive?: boolean | null
          message: string
          reference_number: string
          sender_contact: string
          sender_name: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          category?: string
          consent_given?: boolean
          created_at?: string
          id?: string
          ip_hash?: string | null
          is_sensitive?: boolean | null
          message?: string
          reference_number?: string
          sender_contact?: string
          sender_name?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      enquiry_messages: {
        Row: {
          body: string
          created_at: string
          enquiry_id: string
          id: string
          is_staff_reply: boolean
          sender_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          enquiry_id: string
          id?: string
          is_staff_reply?: boolean
          sender_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          enquiry_id?: string
          id?: string
          is_staff_reply?: boolean
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enquiry_messages_enquiry_id_fkey"
            columns: ["enquiry_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      estate_streets: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          cancelled_at: string | null
          checked_in_at: string | null
          checked_in_by: string | null
          event_id: string
          guest_email: string | null
          guest_name: string | null
          guest_phone: string | null
          id: string
          registered_at: string
          status: string
          user_id: string | null
        }
        Insert: {
          cancelled_at?: string | null
          checked_in_at?: string | null
          checked_in_by?: string | null
          event_id: string
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          registered_at?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          cancelled_at?: string | null
          checked_in_at?: string | null
          checked_in_by?: string | null
          event_id?: string
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          registered_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          capacity: number | null
          category: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string
          end_at: string | null
          gallery_urls: string[]
          id: string
          is_demo: boolean
          organiser_name: string | null
          published_at: string | null
          rsvp_deadline: string | null
          schedule: Json
          slug: string
          start_at: string
          status: string
          time_tbd: boolean
          title: string
          updated_at: string
          venue: string | null
          venue_tbd: boolean
          visibility: string
        }
        Insert: {
          capacity?: number | null
          category: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          end_at?: string | null
          gallery_urls?: string[]
          id?: string
          is_demo?: boolean
          organiser_name?: string | null
          published_at?: string | null
          rsvp_deadline?: string | null
          schedule?: Json
          slug: string
          start_at: string
          status?: string
          time_tbd?: boolean
          title: string
          updated_at?: string
          venue?: string | null
          venue_tbd?: boolean
          visibility?: string
        }
        Update: {
          capacity?: number | null
          category?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          end_at?: string | null
          gallery_urls?: string[]
          id?: string
          is_demo?: boolean
          organiser_name?: string | null
          published_at?: string | null
          rsvp_deadline?: string | null
          schedule?: Json
          slug?: string
          start_at?: string
          status?: string
          time_tbd?: boolean
          title?: string
          updated_at?: string
          venue?: string | null
          venue_tbd?: boolean
          visibility?: string
        }
        Relationships: []
      }
      financial_reports: {
        Row: {
          approved_by: string | null
          created_at: string
          id: string
          period_label: string
          published_at: string | null
          status: string
          summary: Json
          title: string
          total_expenditure_ngn: number
          total_income_ngn: number
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          id?: string
          period_label: string
          published_at?: string | null
          status?: string
          summary?: Json
          title: string
          total_expenditure_ngn?: number
          total_income_ngn?: number
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          id?: string
          period_label?: string
          published_at?: string | null
          status?: string
          summary?: Json
          title?: string
          total_expenditure_ngn?: number
          total_income_ngn?: number
        }
        Relationships: []
      }
      fundraising_campaigns: {
        Row: {
          created_at: string
          description: string | null
          goal_ngn: number
          id: string
          slug: string
          status: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          goal_ngn: number
          id?: string
          slug: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          goal_ngn?: number
          id?: string
          slug?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          amount_ngn: number
          category: string
          created_at: string
          currency: string
          description: string
          entry_type: string
          id: string
          occurred_at: string
          recorded_by: string | null
          reference_code: string | null
          reverses_entry_id: string | null
        }
        Insert: {
          amount_ngn: number
          category: string
          created_at?: string
          currency?: string
          description: string
          entry_type: string
          id?: string
          occurred_at?: string
          recorded_by?: string | null
          reference_code?: string | null
          reverses_entry_id?: string | null
        }
        Update: {
          amount_ngn?: number
          category?: string
          created_at?: string
          currency?: string
          description?: string
          entry_type?: string
          id?: string
          occurred_at?: string
          recorded_by?: string | null
          reference_code?: string | null
          reverses_entry_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_reverses_entry_id_fkey"
            columns: ["reverses_entry_id"]
            isOneToOne: false
            referencedRelation: "ledger_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_reports: {
        Row: {
          business_id: string | null
          created_at: string
          details: string | null
          handled_by: string | null
          id: string
          listing_id: string | null
          reason: string
          reporter_id: string | null
          resolution_note: string | null
          status: string
          updated_at: string
        }
        Insert: {
          business_id?: string | null
          created_at?: string
          details?: string | null
          handled_by?: string | null
          id?: string
          listing_id?: string | null
          reason: string
          reporter_id?: string | null
          resolution_note?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          details?: string | null
          handled_by?: string | null
          id?: string
          listing_id?: string | null
          reason?: string
          reporter_id?: string | null
          resolution_note?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "business_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_conversations: {
        Row: {
          business_id: string
          buyer_contact: string | null
          buyer_id: string | null
          buyer_name: string
          buyer_unread_count: number
          created_at: string
          id: string
          last_message_at: string
          last_message_preview: string | null
          listing_id: string | null
          seller_id: string
          seller_unread_count: number
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          business_id: string
          buyer_contact?: string | null
          buyer_id?: string | null
          buyer_name: string
          buyer_unread_count?: number
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          listing_id?: string | null
          seller_id: string
          seller_unread_count?: number
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          buyer_contact?: string | null
          buyer_id?: string | null
          buyer_name?: string
          buyer_unread_count?: number
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          listing_id?: string | null
          seller_id?: string
          seller_unread_count?: number
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_conversations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "business_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string | null
          sender_name: string
          sender_role: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_name: string
          sender_role: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_name?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "marketplace_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt_text: string | null
          bucket: string
          caption: string | null
          created_at: string
          id: string
          is_official: boolean
          mime_type: string | null
          object_path: string
          size_bytes: number | null
          uploaded_by: string | null
        }
        Insert: {
          alt_text?: string | null
          bucket: string
          caption?: string | null
          created_at?: string
          id?: string
          is_official?: boolean
          mime_type?: string | null
          object_path: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          bucket?: string
          caption?: string | null
          created_at?: string
          id?: string
          is_official?: boolean
          mime_type?: string | null
          object_path?: string
          size_bytes?: number | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      member_private_details: {
        Row: {
          contact_verified_at: string | null
          data_request_note: string | null
          data_request_status: string | null
          data_requested_at: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          estate_zone: string | null
          house_number: string | null
          ndpa_consent_at: string | null
          ndpa_consent_version: string | null
          phone: string | null
          phone_normalized: string | null
          residency_status: string | null
          street_name: string | null
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }
        Insert: {
          contact_verified_at?: string | null
          data_request_note?: string | null
          data_request_status?: string | null
          data_requested_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          estate_zone?: string | null
          house_number?: string | null
          ndpa_consent_at?: string | null
          ndpa_consent_version?: string | null
          phone?: string | null
          phone_normalized?: string | null
          residency_status?: string | null
          street_name?: string | null
          updated_at?: string
          user_id: string
          whatsapp_number?: string | null
        }
        Update: {
          contact_verified_at?: string | null
          data_request_note?: string | null
          data_request_status?: string | null
          data_requested_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          estate_zone?: string | null
          house_number?: string | null
          ndpa_consent_at?: string | null
          ndpa_consent_version?: string | null
          phone?: string | null
          phone_normalized?: string | null
          residency_status?: string | null
          street_name?: string | null
          updated_at?: string
          user_id?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      member_profiles: {
        Row: {
          academic_level: string | null
          avatar_url: string | null
          bio: string | null
          committee_interests: string[]
          created_at: string
          directory_opt_in: boolean
          education_qualification: string | null
          employment_status: string | null
          full_name: string
          gender: string | null
          id: string
          industry: string | null
          interests: string[]
          is_demo: boolean
          membership_number: string | null
          membership_status: string
          occupation: string | null
          owns_business: boolean
          show_email_in_directory: boolean
          show_phone_in_directory: boolean
          social_link: string | null
          state_of_origin: string | null
          updated_at: string
          username: string | null
        }
        Insert: {
          academic_level?: string | null
          avatar_url?: string | null
          bio?: string | null
          committee_interests?: string[]
          created_at?: string
          directory_opt_in?: boolean
          education_qualification?: string | null
          employment_status?: string | null
          full_name?: string
          gender?: string | null
          id: string
          industry?: string | null
          interests?: string[]
          is_demo?: boolean
          membership_number?: string | null
          membership_status?: string
          occupation?: string | null
          owns_business?: boolean
          show_email_in_directory?: boolean
          show_phone_in_directory?: boolean
          social_link?: string | null
          state_of_origin?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          academic_level?: string | null
          avatar_url?: string | null
          bio?: string | null
          committee_interests?: string[]
          created_at?: string
          directory_opt_in?: boolean
          education_qualification?: string | null
          employment_status?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          industry?: string | null
          interests?: string[]
          is_demo?: boolean
          membership_number?: string | null
          membership_status?: string
          occupation?: string | null
          owns_business?: boolean
          show_email_in_directory?: boolean
          show_phone_in_directory?: boolean
          social_link?: string | null
          state_of_origin?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      member_skills: {
        Row: {
          skill_id: string
          user_id: string
        }
        Insert: {
          skill_id: string
          user_id: string
        }
        Update: {
          skill_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_applications: {
        Row: {
          clarification_request_note: string | null
          created_at: string
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_notes: string | null
          status: string
          submitted_at: string | null
          submitted_snapshot: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          clarification_request_note?: string | null
          created_at?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          status?: string
          submitted_at?: string | null
          submitted_snapshot?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          clarification_request_note?: string | null
          created_at?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          status?: string
          submitted_at?: string | null
          submitted_snapshot?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      membership_cards: {
        Row: {
          id: string
          issued_at: string
          membership_number: string
          revoked_at: string | null
          revoked_reason: string | null
          status: string
          user_id: string
          verification_token: string
        }
        Insert: {
          id?: string
          issued_at?: string
          membership_number: string
          revoked_at?: string | null
          revoked_reason?: string | null
          status?: string
          user_id: string
          verification_token: string
        }
        Update: {
          id?: string
          issued_at?: string
          membership_number?: string
          revoked_at?: string | null
          revoked_reason?: string | null
          status?: string
          user_id?: string
          verification_token?: string
        }
        Relationships: []
      }
      membership_status_history: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: string | null
          id: string
          reason: string | null
          to_status: string
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          reason?: string | null
          to_status: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          reason?: string | null
          to_status?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          email_enabled: boolean
          in_app_announcements: boolean
          in_app_events: boolean
          in_app_marketplace: boolean
          in_app_messages: boolean
          in_app_opportunities: boolean
          push_enabled: boolean
          sms_enabled: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        Insert: {
          email_enabled?: boolean
          in_app_announcements?: boolean
          in_app_events?: boolean
          in_app_marketplace?: boolean
          in_app_messages?: boolean
          in_app_opportunities?: boolean
          push_enabled?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          email_enabled?: boolean
          in_app_announcements?: boolean
          in_app_events?: boolean
          in_app_marketplace?: boolean
          in_app_messages?: boolean
          in_app_opportunities?: boolean
          push_enabled?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          is_read: boolean
          link_url: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link_url?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link_url?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      officer_terms: {
        Row: {
          biography: string | null
          created_at: string
          full_name: string
          handover_notes: string | null
          id: string
          is_current: boolean
          is_demo: boolean
          is_past: boolean
          is_published: boolean
          photo_url: string | null
          position_title: string
          role_id: string | null
          term_end: string | null
          term_start: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          biography?: string | null
          created_at?: string
          full_name: string
          handover_notes?: string | null
          id?: string
          is_current?: boolean
          is_demo?: boolean
          is_past?: boolean
          is_published?: boolean
          photo_url?: string | null
          position_title: string
          role_id?: string | null
          term_end?: string | null
          term_start?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          biography?: string | null
          created_at?: string
          full_name?: string
          handover_notes?: string | null
          id?: string
          is_current?: boolean
          is_demo?: boolean
          is_past?: boolean
          is_published?: boolean
          photo_url?: string | null
          position_title?: string
          role_id?: string | null
          term_end?: string | null
          term_start?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "officer_terms_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          application_url: string | null
          category: string
          cover_image_url: string | null
          created_at: string
          deadline: string | null
          description: string
          eligibility: string | null
          id: string
          is_demo: boolean
          is_featured: boolean
          location: string | null
          organisation: string
          published_at: string | null
          rejection_reason: string | null
          reviewed_by: string | null
          slug: string
          source_name: string | null
          source_url: string | null
          status: string
          submitted_by: string | null
          title: string
          updated_at: string
          work_mode: string
        }
        Insert: {
          application_url?: string | null
          category: string
          cover_image_url?: string | null
          created_at?: string
          deadline?: string | null
          description: string
          eligibility?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          location?: string | null
          organisation: string
          published_at?: string | null
          rejection_reason?: string | null
          reviewed_by?: string | null
          slug: string
          source_name?: string | null
          source_url?: string | null
          status?: string
          submitted_by?: string | null
          title: string
          updated_at?: string
          work_mode?: string
        }
        Update: {
          application_url?: string | null
          category?: string
          cover_image_url?: string | null
          created_at?: string
          deadline?: string | null
          description?: string
          eligibility?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          location?: string | null
          organisation?: string
          published_at?: string | null
          rejection_reason?: string | null
          reviewed_by?: string | null
          slug?: string
          source_name?: string | null
          source_url?: string | null
          status?: string
          submitted_by?: string | null
          title?: string
          updated_at?: string
          work_mode?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          author_id: string | null
          created_at: string
          id: string
          is_demo: boolean
          published_at: string | null
          rejection_reason: string | null
          reviewer_id: string | null
          sections: Json
          slug: string
          status: string
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          published_at?: string | null
          rejection_reason?: string | null
          reviewer_id?: string | null
          sections?: Json
          slug: string
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          published_at?: string | null
          rejection_reason?: string | null
          reviewer_id?: string | null
          sections?: Json
          slug?: string
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_obligations: {
        Row: {
          amount_ngn: number
          created_at: string
          due_date: string | null
          id: string
          schedule_id: string
          status: string
          user_id: string
        }
        Insert: {
          amount_ngn: number
          created_at?: string
          due_date?: string | null
          id?: string
          schedule_id: string
          status?: string
          user_id: string
        }
        Update: {
          amount_ngn?: number
          created_at?: string
          due_date?: string | null
          id?: string
          schedule_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_obligations_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "dues_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          code: string
          description: string | null
          id: string
          module: string
        }
        Insert: {
          code: string
          description?: string | null
          id?: string
          module: string
        }
        Update: {
          code?: string
          description?: string | null
          id?: string
          module?: string
        }
        Relationships: []
      }
      poll_options: {
        Row: {
          id: string
          label: string
          poll_id: string
          sort_order: number
        }
        Insert: {
          id?: string
          label: string
          poll_id: string
          sort_order?: number
        }
        Update: {
          id?: string
          label?: string
          poll_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          closes_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          eligible_scope: string
          id: string
          opens_at: string | null
          status: string
          title: string
        }
        Insert: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          eligible_scope?: string
          id?: string
          opens_at?: string | null
          status?: string
          title: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          eligible_scope?: string
          id?: string
          opens_at?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      project_milestones: {
        Row: {
          completed_at: string | null
          due_date: string | null
          id: string
          is_completed: boolean
          project_id: string
          sort_order: number
          title: string
        }
        Insert: {
          completed_at?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          project_id: string
          sort_order?: number
          title: string
        }
        Update: {
          completed_at?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          project_id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_updates: {
        Row: {
          author_id: string | null
          created_at: string
          id: string
          project_id: string
          summary: string
        }
        Insert: {
          author_id?: string | null
          created_at?: string
          id?: string
          project_id: string
          summary: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          id?: string
          project_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          approved_budget_ngn: number | null
          committee_id: string | null
          created_at: string
          end_date: string | null
          id: string
          is_public_summary: boolean
          objectives: string | null
          outcomes: string | null
          owner_id: string | null
          progress_percent: number
          slug: string
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          approved_budget_ngn?: number | null
          committee_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          is_public_summary?: boolean
          objectives?: string | null
          outcomes?: string | null
          owner_id?: string | null
          progress_percent?: number
          slug: string
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          approved_budget_ngn?: number | null
          committee_id?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          is_public_summary?: boolean
          objectives?: string | null
          outcomes?: string | null
          owner_id?: string | null
          progress_percent?: number
          slug?: string
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_committee_id_fkey"
            columns: ["committee_id"]
            isOneToOne: false
            referencedRelation: "committees"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          is_active: boolean
          last_error: string | null
          last_used_at: string | null
          p256dh: string
          topics: string[]
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_used_at?: string | null
          p256dh: string
          topics?: string[]
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_used_at?: string | null
          p256dh?: string
          topics?: string[]
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      receipts: {
        Row: {
          amount_ngn: number
          id: string
          issued_at: string
          receipt_number: string
          transaction_id: string
          user_id: string | null
        }
        Insert: {
          amount_ngn: number
          id?: string
          issued_at?: string
          receipt_number: string
          transaction_id: string
          user_id?: string | null
        }
        Update: {
          amount_ngn?: number
          id?: string
          issued_at?: string
          receipt_number?: string
          transaction_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "receipts_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      role_assignments: {
        Row: {
          assigned_by: string | null
          created_at: string
          ends_at: string | null
          id: string
          revoked_at: string | null
          role_id: string
          scope_id: string | null
          scope_type: string
          starts_at: string
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          revoked_at?: string | null
          role_id: string
          scope_id?: string | null
          scope_type?: string
          starts_at?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          ends_at?: string | null
          id?: string
          revoked_at?: string | null
          role_id?: string
          scope_id?: string | null
          scope_type?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_assignments_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_provisional: boolean
          is_system: boolean
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_provisional?: boolean
          is_system?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_provisional?: boolean
          is_system?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      saved_opportunities: {
        Row: {
          created_at: string
          opportunity_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          opportunity_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          opportunity_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_opportunities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          category: string
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          category: string
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          category?: string
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      skills: {
        Row: {
          category: string
          id: string
          name: string
        }
        Insert: {
          category: string
          id?: string
          name: string
        }
        Update: {
          category?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount_ngn: number
          created_at: string
          currency: string
          id: string
          idempotency_key: string | null
          obligation_id: string | null
          paid_at: string | null
          provider: string
          provider_reference: string | null
          status: string
          user_id: string | null
          verified_by: string | null
        }
        Insert: {
          amount_ngn: number
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string | null
          obligation_id?: string | null
          paid_at?: string | null
          provider?: string
          provider_reference?: string | null
          status?: string
          user_id?: string | null
          verified_by?: string | null
        }
        Update: {
          amount_ngn?: number
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string | null
          obligation_id?: string | null
          paid_at?: string | null
          provider?: string
          provider_reference?: string | null
          status?: string
          user_id?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "payment_obligations"
            referencedColumns: ["id"]
          },
        ]
      }
      welfare_case_notes: {
        Row: {
          author_id: string | null
          case_id: string
          created_at: string
          id: string
          is_private_officer_note: boolean
          note: string
        }
        Insert: {
          author_id?: string | null
          case_id: string
          created_at?: string
          id?: string
          is_private_officer_note?: boolean
          note: string
        }
        Update: {
          author_id?: string | null
          case_id?: string
          created_at?: string
          id?: string
          is_private_officer_note?: boolean
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "welfare_case_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "welfare_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      welfare_cases: {
        Row: {
          assigned_to: string | null
          created_at: string
          id: string
          reference_number: string
          reporter_id: string
          status: string
          subject: string
          summary: string
          updated_at: string
          urgency: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          id?: string
          reference_number: string
          reporter_id: string
          status?: string
          subject: string
          summary: string
          updated_at?: string
          urgency?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          id?: string
          reference_number?: string
          reporter_id?: string
          status?: string
          subject?: string
          summary?: string
          updated_at?: string
          urgency?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_membership_application: {
        Args: { p_application_id: string; p_notes?: string }
        Returns: Json
      }
      complete_automatic_membership: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      create_marketplace_conversation: {
        Args: {
          p_business_id: string
          p_buyer_contact?: string
          p_buyer_name?: string
          p_listing_id?: string
          p_message?: string
          p_subject?: string
        }
        Returns: Json
      }
      deactivate_push_subscriptions: {
        Args: {
          p_reason?: string
          p_server_secret?: string
          p_subscription_ids: string[]
        }
        Returns: number
      }
      get_admin_push_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_push_targets_for_broadcast: {
        Args: {
          p_audience?: string
          p_category?: string
          p_server_secret?: string
          p_target_role_id?: string
        }
        Returns: {
          auth: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }[]
      }
      get_push_targets_for_users: {
        Args: {
          p_category?: string
          p_server_secret?: string
          p_user_ids: string[]
        }
        Returns: {
          auth: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }[]
      }
      publish_constitution_version: {
        Args: { p_version_id: string }
        Returns: undefined
      }
      reissue_membership_card: {
        Args: { p_reason?: string; p_user_id: string }
        Returns: Json
      }
      reject_membership_application: {
        Args: { p_application_id: string; p_reason: string }
        Returns: undefined
      }
      remove_push_subscription: {
        Args: { p_endpoint: string }
        Returns: boolean
      }
      reply_marketplace_conversation: {
        Args: { p_body: string; p_conversation_id: string }
        Returns: Json
      }
      request_application_clarification: {
        Args: { p_application_id: string; p_note: string }
        Returns: undefined
      }
      rsvp_to_event: {
        Args: {
          p_event_id: string
          p_guest_email?: string
          p_guest_name?: string
          p_guest_phone?: string
        }
        Returns: Json
      }
      update_member_status: {
        Args: { p_new_status: string; p_reason: string; p_user_id: string }
        Returns: undefined
      }
      upsert_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_topics?: string[]
          p_user_agent?: string
        }
        Returns: Json
      }
      verify_membership_card: { Args: { p_token: string }; Returns: Json }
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
