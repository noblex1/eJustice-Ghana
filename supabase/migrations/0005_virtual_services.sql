-- Virtual Legal Services - AI Judges, Lawyers, and Mediators
-- Migration: 0005_virtual_services.sql

-- Virtual Judges (AI)
CREATE TABLE IF NOT EXISTS virtual_judges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  title TEXT NOT NULL, -- Justice, Lord Justice, etc.
  court_level TEXT NOT NULL CHECK (court_level IN ('High Court', 'Court of Appeal', 'Supreme Court')),
  specializations TEXT[] DEFAULT '{}', -- Areas of expertise
  avatar_url TEXT,
  bio TEXT,
  appointment_date DATE DEFAULT CURRENT_DATE,
  cases_handled INT DEFAULT 0,
  availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'offline')),
  ai_model TEXT DEFAULT 'claude-3.5-sonnet', -- AI model powering this judge
  personality_traits JSONB DEFAULT '{}', -- Personality configuration for AI
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

-- Virtual Lawyers (AI)
CREATE TABLE IF NOT EXISTS virtual_lawyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  specializations TEXT[] DEFAULT '{}',
  practice_areas TEXT[] DEFAULT '{}',
  avatar_url TEXT,
  bio TEXT,
  bar_admission_year INT,
  cases_handled INT DEFAULT 0,
  success_rate DECIMAL(5,2) DEFAULT 0.00, -- Percentage
  availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'offline')),
  hourly_rate DECIMAL(10,2), -- Virtual consultation rate
  languages TEXT[] DEFAULT '{English}',
  ai_model TEXT DEFAULT 'claude-3.5-sonnet',
  personality_traits JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

-- Virtual Mediators (AI)
CREATE TABLE IF NOT EXISTS virtual_mediators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  specializations TEXT[] DEFAULT '{}', -- Family, Commercial, Land, etc.
  avatar_url TEXT,
  bio TEXT,
  mediation_style TEXT, -- facilitative, evaluative, transformative
  cases_mediated INT DEFAULT 0,
  settlement_rate DECIMAL(5,2) DEFAULT 0.00, -- Success rate percentage
  availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('available', 'busy', 'offline')),
  session_rate DECIMAL(10,2),
  languages TEXT[] DEFAULT '{English}',
  ai_model TEXT DEFAULT 'claude-3.5-sonnet',
  personality_traits JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

-- Virtual Consultations
CREATE TABLE IF NOT EXISTS virtual_consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL CHECK (service_type IN ('judge', 'lawyer', 'mediator')),
  service_provider_id UUID NOT NULL, -- References virtual_judges, virtual_lawyers, or virtual_mediators
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  consultation_type TEXT NOT NULL, -- 'legal_advice', 'case_review', 'mediation', 'opinion'
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  duration_minutes INT,
  cost DECIMAL(10,2),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Consultation Messages (Chat History)
CREATE TABLE IF NOT EXISTS consultation_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES virtual_consultations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'ai')),
  sender_id UUID, -- user_id or virtual service provider id
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'document', 'image', 'audio')),
  attachments JSONB DEFAULT '[]', -- Array of attachment URLs
  metadata JSONB DEFAULT '{}', -- Additional data (tokens used, model, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Opinions & Recommendations
CREATE TABLE IF NOT EXISTS ai_opinions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES virtual_consultations(id) ON DELETE CASCADE,
  virtual_judge_id UUID REFERENCES virtual_judges(id) ON DELETE SET NULL,
  opinion_type TEXT NOT NULL, -- 'preliminary', 'final', 'advisory'
  subject TEXT NOT NULL,
  opinion_text TEXT NOT NULL,
  legal_basis TEXT[], -- References to laws, cases, etc.
  confidence_score DECIMAL(5,2), -- AI confidence in the opinion
  dissenting_views TEXT, -- Alternative perspectives
  recommendations TEXT[],
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Virtual Case Assignments
CREATE TABLE IF NOT EXISTS virtual_case_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  virtual_judge_id UUID REFERENCES virtual_judges(id) ON DELETE SET NULL,
  virtual_lawyer_id UUID REFERENCES virtual_lawyers(id) ON DELETE SET NULL,
  role TEXT NOT NULL, -- 'judge', 'plaintiff_counsel', 'defendant_counsel', 'advisor'
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'withdrawn')),
  notes TEXT
);

-- Virtual Service Analytics
CREATE TABLE IF NOT EXISTS virtual_service_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type TEXT NOT NULL CHECK (service_type IN ('judge', 'lawyer', 'mediator')),
  service_provider_id UUID NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  consultations_count INT DEFAULT 0,
  total_duration_minutes INT DEFAULT 0,
  messages_sent INT DEFAULT 0,
  tokens_used INT DEFAULT 0,
  user_satisfaction_avg DECIMAL(3,2), -- Average rating 0-5
  revenue_generated DECIMAL(10,2) DEFAULT 0.00,
  UNIQUE(service_type, service_provider_id, date)
);

-- User Ratings & Feedback
CREATE TABLE IF NOT EXISTS virtual_service_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id UUID NOT NULL REFERENCES virtual_consultations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback TEXT,
  helpful_score INT DEFAULT 0, -- How many users found this helpful
  categories TEXT[], -- 'accurate', 'clear', 'timely', 'professional', etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_virtual_judges_court_level ON virtual_judges(court_level);
CREATE INDEX IF NOT EXISTS idx_virtual_judges_status ON virtual_judges(status);
CREATE INDEX IF NOT EXISTS idx_virtual_judges_availability ON virtual_judges(availability_status);

CREATE INDEX IF NOT EXISTS idx_virtual_lawyers_status ON virtual_lawyers(status);
CREATE INDEX IF NOT EXISTS idx_virtual_lawyers_availability ON virtual_lawyers(availability_status);

CREATE INDEX IF NOT EXISTS idx_virtual_mediators_status ON virtual_mediators(status);
CREATE INDEX IF NOT EXISTS idx_virtual_mediators_availability ON virtual_mediators(availability_status);

CREATE INDEX IF NOT EXISTS idx_virtual_consultations_user_id ON virtual_consultations(user_id);
CREATE INDEX IF NOT EXISTS idx_virtual_consultations_status ON virtual_consultations(status);
CREATE INDEX IF NOT EXISTS idx_virtual_consultations_service_type ON virtual_consultations(service_type);
CREATE INDEX IF NOT EXISTS idx_virtual_consultations_case_id ON virtual_consultations(case_id);

CREATE INDEX IF NOT EXISTS idx_consultation_messages_consultation_id ON consultation_messages(consultation_id);
CREATE INDEX IF NOT EXISTS idx_consultation_messages_created_at ON consultation_messages(created_at);

CREATE INDEX IF NOT EXISTS idx_ai_opinions_consultation_id ON ai_opinions(consultation_id);
CREATE INDEX IF NOT EXISTS idx_virtual_case_assignments_case_id ON virtual_case_assignments(case_id);

-- Row Level Security
ALTER TABLE virtual_judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_lawyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_mediators ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_opinions ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_case_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_service_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE virtual_service_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Virtual Service Providers (public read)
CREATE POLICY "Virtual judges are viewable by authenticated users"
  ON virtual_judges FOR SELECT
  TO authenticated
  USING (status = 'active');

CREATE POLICY "Virtual lawyers are viewable by authenticated users"
  ON virtual_lawyers FOR SELECT
  TO authenticated
  USING (status = 'active');

CREATE POLICY "Virtual mediators are viewable by authenticated users"
  ON virtual_mediators FOR SELECT
  TO authenticated
  USING (status = 'active');

-- RLS Policies - Consultations
CREATE POLICY "Users can view their own consultations"
  ON virtual_consultations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create consultations"
  ON virtual_consultations FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own consultations"
  ON virtual_consultations FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies - Messages
CREATE POLICY "Users can view messages from their consultations"
  ON consultation_messages FOR SELECT
  TO authenticated
  USING (
    consultation_id IN (
      SELECT id FROM virtual_consultations WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in their consultations"
  ON consultation_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    consultation_id IN (
      SELECT id FROM virtual_consultations WHERE user_id = auth.uid()
    )
  );

-- RLS Policies - Opinions
CREATE POLICY "Users can view opinions from their consultations"
  ON ai_opinions FOR SELECT
  TO authenticated
  USING (
    consultation_id IN (
      SELECT id FROM virtual_consultations WHERE user_id = auth.uid()
    )
  );

-- RLS Policies - Ratings
CREATE POLICY "Users can view their own ratings"
  ON virtual_service_ratings FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create ratings for their consultations"
  ON virtual_service_ratings FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Functions
CREATE OR REPLACE FUNCTION update_virtual_service_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_virtual_consultations_timestamp
  BEFORE UPDATE ON virtual_consultations
  FOR EACH ROW
  EXECUTE FUNCTION update_virtual_service_timestamp();

-- Function to update analytics
CREATE OR REPLACE FUNCTION update_virtual_service_analytics_on_completion()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    INSERT INTO virtual_service_analytics (
      service_type,
      service_provider_id,
      date,
      consultations_count,
      total_duration_minutes,
      revenue_generated
    ) VALUES (
      NEW.service_type,
      NEW.service_provider_id,
      CURRENT_DATE,
      1,
      COALESCE(NEW.duration_minutes, 0),
      COALESCE(NEW.cost, 0)
    )
    ON CONFLICT (service_type, service_provider_id, date)
    DO UPDATE SET
      consultations_count = virtual_service_analytics.consultations_count + 1,
      total_duration_minutes = virtual_service_analytics.total_duration_minutes + COALESCE(NEW.duration_minutes, 0),
      revenue_generated = virtual_service_analytics.revenue_generated + COALESCE(NEW.cost, 0);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_analytics_on_consultation_completion
  AFTER UPDATE ON virtual_consultations
  FOR EACH ROW
  EXECUTE FUNCTION update_virtual_service_analytics_on_completion();
