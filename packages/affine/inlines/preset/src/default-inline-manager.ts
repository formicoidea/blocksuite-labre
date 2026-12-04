import { CommentInlineSpecExtension } from '@labre/affine-inline-comment';
import { FootNoteInlineSpecExtension } from '@labre/affine-inline-footnote';
import { LatexInlineSpecExtension } from '@labre/affine-inline-latex';
import { LinkInlineSpecExtension } from '@labre/affine-inline-link';
import { MentionInlineSpecExtension } from '@labre/affine-inline-mention';
import { ReferenceInlineSpecExtension } from '@labre/affine-inline-reference';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { InlineManagerExtension } from '@labre/std/inline';

import {
  BackgroundInlineSpecExtension,
  BoldInlineSpecExtension,
  CodeInlineSpecExtension,
  ColorInlineSpecExtension,
  ItalicInlineSpecExtension,
  OverlineInlineSpecExtension,
  StrikeInlineSpecExtension,
  UnderlineInlineSpecExtension,
} from './inline-spec';

export const DefaultInlineManagerExtension =
  InlineManagerExtension<AffineTextAttributes>({
    id: 'DefaultInlineManager',
    // The rich texts of paragraphs, lists, callouts, tables and database
    // cells read this manager's schema: a host inline (HostInlineSpecExtension)
    // only survives normalisation if it is appended here.
    hostSpecs: true,
    specs: [
      BoldInlineSpecExtension.identifier,
      ItalicInlineSpecExtension.identifier,
      UnderlineInlineSpecExtension.identifier,
      OverlineInlineSpecExtension.identifier,
      StrikeInlineSpecExtension.identifier,
      CodeInlineSpecExtension.identifier,
      BackgroundInlineSpecExtension.identifier,
      ColorInlineSpecExtension.identifier,
      LatexInlineSpecExtension.identifier,
      ReferenceInlineSpecExtension.identifier,
      LinkInlineSpecExtension.identifier,
      FootNoteInlineSpecExtension.identifier,
      MentionInlineSpecExtension.identifier,
      CommentInlineSpecExtension.identifier,
    ],
  });
