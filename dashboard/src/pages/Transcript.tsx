import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Download, ExternalLink, FileText, Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SITE } from '@/lib/site';
import { fetchTranscriptHtml, parseTranscriptId } from '@/lib/transcripts';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; html: string; url: string }
  | { status: 'error'; message: string; url: string | null };

function downloadHtml(html: string, filename: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function TranscriptPage() {
  const { transcriptId = '' } = useParams<{ transcriptId: string }>();
  const parsed = useMemo(() => parseTranscriptId(transcriptId), [transcriptId]);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    void (async () => {
      if (!parsed) {
        if (!cancelled) {
          setState({
            status: 'error',
            message: 'Invalid transcript link. Expected /transcripts/{guildId}-{ticketId}.',
            url: null,
          });
        }
        return;
      }

      const result = await fetchTranscriptHtml(parsed.id);
      if (cancelled) return;

      if (result.ok) {
        setState({ status: 'ready', html: result.html, url: result.url });
      } else {
        setState({ status: 'error', message: result.error, url: result.url });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [parsed]);

  return (
    <div className='mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-6 sm:py-10'>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className='mb-6 flex flex-wrap items-center justify-between gap-3'
      >
        <div className='space-y-2'>
          <Badge variant='outline' className='border-primary/30 text-primary'>
            Ticket Transcript
          </Badge>
          <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
            {parsed ? `Transcript ${parsed.shortId}` : 'Transcript'}
          </h1>
          <p className='text-sm text-muted-foreground'>
            Secure log from {SITE.name}
            {parsed ? ` · Guild ${parsed.guildId}` : ''}
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' size='sm' className='rounded-full' render={<Link to='/' />}>
            <ArrowLeft data-icon='inline-start' />
            Home
          </Button>
          {state.status === 'ready' && (
            <>
              <Button
                variant='outline'
                size='sm'
                className='rounded-full'
                render={<a href={state.url} target='_blank' rel='noreferrer' />}
              >
                <ExternalLink data-icon='inline-start' />
                Open raw
              </Button>
              <Button
                size='sm'
                className='rounded-full'
                onClick={() =>
                  downloadHtml(state.html, `transcript-${parsed?.id ?? 'ticket'}.html`)
                }
              >
                <Download data-icon='inline-start' />
                Download
              </Button>
            </>
          )}
        </div>
      </motion.div>

      {state.status === 'loading' && (
        <Card className='border-border/60 bg-card/80'>
          <CardContent className='flex items-center gap-3 py-16 text-muted-foreground'>
            <Loader2 className='size-5 animate-spin text-primary' />
            Loading transcript…
          </CardContent>
        </Card>
      )}

      {state.status === 'error' && (
        <Card className='border-border/60 bg-card/80'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-base'>
              <FileText className='size-4 text-primary' />
              Transcript unavailable
            </CardTitle>
            <CardDescription>{state.message}</CardDescription>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Close the ticket again after deploying the latest bot build so the HTML is saved for the
            website viewer.
          </CardContent>
        </Card>
      )}

      {state.status === 'ready' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className='overflow-hidden rounded-2xl border border-border/60 bg-[#313338] shadow-xl shadow-primary/5'
        >
          <iframe
            title={`Ticket transcript ${parsed?.shortId ?? ''}`}
            srcDoc={state.html}
            sandbox='allow-same-origin allow-scripts allow-popups allow-popups-to-escape-sandbox'
            className='min-h-[70vh] w-full border-0 bg-[#313338]'
          />
        </motion.div>
      )}
    </div>
  );
}
