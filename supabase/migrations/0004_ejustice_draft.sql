-- eJustice Draft AI - Legal Document Drafting System
-- Migration: 0004_ejustice_draft.sql

-- Document Templates
CREATE TABLE IF NOT EXISTS document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- pleading, contract, affidavit, motion, letter, etc.
  description TEXT,
  content TEXT NOT NULL, -- Template content with placeholders
  variables JSONB DEFAULT '[]', -- Array of variable definitions {name, label, type, required}
  court_type TEXT, -- Supreme Court, Court of Appeal, High Court, etc. (null for general)
  is_official BOOLEAN DEFAULT false, -- Official court-approved template
  is_public BOOLEAN DEFAULT true, -- Available to all users
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'draft'))
);

-- User Drafts
CREATE TABLE IF NOT EXISTS user_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  template_id UUID REFERENCES document_templates(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  document_type TEXT NOT NULL, -- Same categories as templates
  content TEXT NOT NULL, -- Current draft content
  variables JSONB DEFAULT '{}', -- Filled variable values
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL, -- Link to case if applicable
  version INT DEFAULT 1,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'finalized', 'filed', 'archived')),
  ai_suggestions JSONB DEFAULT '[]', -- Store AI suggestions history
  metadata JSONB DEFAULT '{}', -- Additional metadata (word count, last AI interaction, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  finalized_at TIMESTAMPTZ,
  filed_at TIMESTAMPTZ
);

-- Draft Version History
CREATE TABLE IF NOT EXISTS draft_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES user_drafts(id) ON DELETE CASCADE,
  version INT NOT NULL,
  content TEXT NOT NULL,
  variables JSONB DEFAULT '{}',
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  change_summary TEXT, -- Brief description of changes
  UNIQUE(draft_id, version)
);

-- AI Interaction Log
CREATE TABLE IF NOT EXISTS draft_ai_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES user_drafts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL, -- 'generate', 'improve', 'suggest', 'review', 'format'
  prompt TEXT NOT NULL, -- User's request/prompt
  response TEXT NOT NULL, -- AI's response
  content_before TEXT, -- Content before AI modification
  content_after TEXT, -- Content after AI modification
  accepted BOOLEAN DEFAULT NULL, -- User accepted the suggestion
  created_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Draft Sharing & Collaboration
CREATE TABLE IF NOT EXISTS draft_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES user_drafts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor', 'reviewer')),
  invited_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  UNIQUE(draft_id, user_id)
);

-- Draft Comments
CREATE TABLE IF NOT EXISTS draft_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES user_drafts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  selection_start INT, -- Character position for inline comments
  selection_end INT,
  parent_comment_id UUID REFERENCES draft_comments(id) ON DELETE CASCADE, -- For threaded comments
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Usage Statistics
CREATE TABLE IF NOT EXISTS draft_ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  interaction_count INT DEFAULT 0,
  tokens_used INT DEFAULT 0,
  documents_generated INT DEFAULT 0,
  suggestions_accepted INT DEFAULT 0,
  suggestions_rejected INT DEFAULT 0,
  UNIQUE(user_id, date)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_document_templates_category ON document_templates(category);
CREATE INDEX IF NOT EXISTS idx_document_templates_court_type ON document_templates(court_type);
CREATE INDEX IF NOT EXISTS idx_document_templates_status ON document_templates(status);

CREATE INDEX IF NOT EXISTS idx_user_drafts_user_id ON user_drafts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_drafts_status ON user_drafts(status);
CREATE INDEX IF NOT EXISTS idx_user_drafts_case_id ON user_drafts(case_id);
CREATE INDEX IF NOT EXISTS idx_user_drafts_template_id ON user_drafts(template_id);
CREATE INDEX IF NOT EXISTS idx_user_drafts_created_at ON user_drafts(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_draft_versions_draft_id ON draft_versions(draft_id);
CREATE INDEX IF NOT EXISTS idx_draft_ai_interactions_draft_id ON draft_ai_interactions(draft_id);
CREATE INDEX IF NOT EXISTS idx_draft_ai_interactions_user_id ON draft_ai_interactions(user_id);
CREATE INDEX IF NOT EXISTS idx_draft_collaborators_draft_id ON draft_collaborators(draft_id);
CREATE INDEX IF NOT EXISTS idx_draft_collaborators_user_id ON draft_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_draft_comments_draft_id ON draft_comments(draft_id);

-- Row Level Security (RLS)
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_ai_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_ai_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for document_templates
CREATE POLICY "Public templates are viewable by authenticated users"
  ON document_templates FOR SELECT
  TO authenticated
  USING (is_public = true OR created_by = auth.uid());

CREATE POLICY "Users can create templates"
  ON document_templates FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own templates"
  ON document_templates FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid());

-- RLS Policies for user_drafts
CREATE POLICY "Users can view their own drafts and shared drafts"
  ON user_drafts FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() 
    OR id IN (
      SELECT draft_id FROM draft_collaborators 
      WHERE user_id = auth.uid() AND accepted_at IS NOT NULL
    )
  );

CREATE POLICY "Users can create drafts"
  ON user_drafts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own drafts"
  ON user_drafts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own drafts"
  ON user_drafts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for draft_versions
CREATE POLICY "Users can view versions of accessible drafts"
  ON draft_versions FOR SELECT
  TO authenticated
  USING (
    draft_id IN (
      SELECT id FROM user_drafts WHERE user_id = auth.uid()
      UNION
      SELECT draft_id FROM draft_collaborators WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create versions for their drafts"
  ON draft_versions FOR INSERT
  TO authenticated
  WITH CHECK (
    draft_id IN (SELECT id FROM user_drafts WHERE user_id = auth.uid())
  );

-- RLS Policies for draft_ai_interactions
CREATE POLICY "Users can view their own AI interactions"
  ON draft_ai_interactions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create AI interactions"
  ON draft_ai_interactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for draft_collaborators
CREATE POLICY "Users can view collaborators of their drafts"
  ON draft_collaborators FOR SELECT
  TO authenticated
  USING (
    draft_id IN (SELECT id FROM user_drafts WHERE user_id = auth.uid())
    OR user_id = auth.uid()
  );

CREATE POLICY "Draft owners can add collaborators"
  ON draft_collaborators FOR INSERT
  TO authenticated
  WITH CHECK (
    draft_id IN (SELECT id FROM user_drafts WHERE user_id = auth.uid())
  );

-- RLS Policies for draft_comments
CREATE POLICY "Collaborators can view comments"
  ON draft_comments FOR SELECT
  TO authenticated
  USING (
    draft_id IN (
      SELECT id FROM user_drafts WHERE user_id = auth.uid()
      UNION
      SELECT draft_id FROM draft_collaborators WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Collaborators can create comments"
  ON draft_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    draft_id IN (
      SELECT id FROM user_drafts WHERE user_id = auth.uid()
      UNION
      SELECT draft_id FROM draft_collaborators WHERE user_id = auth.uid()
    )
  );

-- RLS Policies for draft_ai_usage
CREATE POLICY "Users can view their own AI usage"
  ON draft_ai_usage FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can insert/update AI usage"
  ON draft_ai_usage FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Functions for updating timestamps
CREATE OR REPLACE FUNCTION update_user_draft_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_drafts_timestamp
  BEFORE UPDATE ON user_drafts
  FOR EACH ROW
  EXECUTE FUNCTION update_user_draft_timestamp();

CREATE TRIGGER update_document_templates_timestamp
  BEFORE UPDATE ON document_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_user_draft_timestamp();

-- Function to increment draft version
CREATE OR REPLACE FUNCTION increment_draft_version()
RETURNS TRIGGER AS $$
BEGIN
  -- Create a version history entry before updating
  INSERT INTO draft_versions (draft_id, version, content, variables, created_by)
  VALUES (OLD.id, OLD.version, OLD.content, OLD.variables, auth.uid());
  
  -- Increment version number
  NEW.version = OLD.version + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create version history when content changes
CREATE TRIGGER create_draft_version_on_content_change
  BEFORE UPDATE OF content ON user_drafts
  FOR EACH ROW
  WHEN (OLD.content IS DISTINCT FROM NEW.content)
  EXECUTE FUNCTION increment_draft_version();
