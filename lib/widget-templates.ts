import { WidgetNamedExample, WidgetSchemaField } from '@/lib/types';

export interface WidgetStarterTemplate {
  id: string;
  name: string;
  description: string;
  category: 'Display' | 'Form' | 'Commerce' | 'Scheduling';
  code: string;
  schemaFields: WidgetSchemaField[];
  defaultExample: Record<string, unknown>;
  namedExamples: WidgetNamedExample[];
}

export const WIDGET_STARTER_TEMPLATES: WidgetStarterTemplate[] = [
  {
    id: 'order_status_card',
    name: 'Order Status Card',
    description: 'Displays real-time order shipping status, itemized summary, and tracking link.',
    category: 'Commerce',
    code: `<Card>
  <Row justify="between" align="center">
    <Col gap="2">
      <Title value="Order {{orderNumber}}" size="md" />
      <Text size="xs" muted>Placed {{orderDate}}</Text>
    </Col>
    <Badge label="{{statusLabel}}" variant="{{statusVariant}}" />
  </Row>
  <Divider />
  <Row justify="between">
    <Col gap="2">
      <Text size="xs" muted>Estimated Delivery</Text>
      <Text size="sm" weight="semibold">{{eta}}</Text>
    </Col>
    <Col gap="2" align="end">
      <Text size="xs" muted>Total</Text>
      <Text size="sm" weight="semibold">{{total}}</Text>
    </Col>
  </Row>
  <Table columns="Item,Qty,Price" rows="{{items}}" />
  <Row gap="8">
    <Button label="Track Shipment" variant="primary" action="open_url" url="{{trackingUrl}}" fullWidth />
    <Button label="Need help" variant="secondary" action="send_message" message="I need help with order {{orderNumber}}" />
  </Row>
</Card>`,
    schemaFields: [
      { key: 'orderNumber', type: 'string', description: 'Customer order ID (e.g. #ORD-4821)', required: true },
      { key: 'orderDate', type: 'string', description: 'Formatted order placement date', required: false },
      { key: 'statusLabel', type: 'string', description: 'Current fulfillment badge label', required: true },
      { key: 'statusVariant', type: 'string', description: 'Badge tone: info, success, warning, or error', required: false },
      { key: 'eta', type: 'string', description: 'Estimated delivery window', required: false },
      { key: 'total', type: 'string', description: 'Formatted order total', required: false },
      { key: 'trackingUrl', type: 'string', description: 'Carrier tracking link', required: false },
      { key: 'items', type: 'array', description: 'Line items array [{Item, Qty, Price}]', required: false },
    ],
    defaultExample: {
      orderNumber: '#ORD-4821',
      orderDate: 'Dec 2, 2026',
      statusLabel: 'Out for Delivery',
      statusVariant: 'info',
      eta: 'Today by 6:00 PM',
      total: '$148.00',
      trackingUrl: 'https://example.com/track/ORD-4821',
      items: [
        { Item: 'Studio Headset Pro', Qty: 1, Price: '$119.00' },
        { Item: 'USB-C Braided Cable', Qty: 2, Price: '$29.00' },
      ],
    },
    namedExamples: [
      {
        id: 'delivered',
        name: 'Delivered Order',
        data: {
          orderNumber: '#ORD-4790',
          orderDate: 'Nov 28, 2026',
          statusLabel: 'Delivered',
          statusVariant: 'success',
          eta: 'Delivered Nov 30',
          total: '$89.00',
          trackingUrl: 'https://example.com/track/ORD-4790',
          items: [{ Item: 'Desk Acoustic Pad', Qty: 1, Price: '$89.00' }],
        },
      },
      {
        id: 'delayed',
        name: 'Weather Delay',
        data: {
          orderNumber: '#ORD-4839',
          orderDate: 'Dec 1, 2026',
          statusLabel: 'Delayed',
          statusVariant: 'warning',
          eta: 'Dec 6, 2026',
          total: '$210.00',
          trackingUrl: 'https://example.com/track/ORD-4839',
          items: [{ Item: 'Conference Mic Array', Qty: 1, Price: '$210.00' }],
        },
      },
    ],
  },
  {
    id: 'support_ticket_form',
    name: 'Support Ticket Form',
    description: 'Collects structured issue details from visitors right inside the chat.',
    category: 'Form',
    code: `<Card>
  <Col gap="4">
    <Row justify="between" align="center">
      <Title value="{{heading}}" size="md" />
      <Badge label="{{queueTag}}" variant="info" />
    </Row>
    <Text size="sm" muted>{{subtitle}}</Text>
  </Col>
  <Divider />
  <Form onSubmitMessage="Create support ticket: email={{email}}, priority={{priority}}, category={{category}}, subject={{subject}}, details={{details}}, urgent={{urgent}}">
    <Input name="email" label="Work Email" type="email" placeholder="alex@company.com" defaultValue="{{prefillEmail}}" required />
    <Row gap="8">
      <Select name="category" label="Topic" defaultValue="technical">
        <Option value="technical" label="Technical Issue" />
        <Option value="billing" label="Billing & Plan" />
        <Option value="account" label="Account Access" />
      </Select>
      <Select name="priority" label="Priority" defaultValue="normal">
        <Option value="low" label="Low" />
        <Option value="normal" label="Normal" />
        <Option value="high" label="High / Urgent" />
      </Select>
    </Row>
    <Input name="subject" label="Subject" placeholder="Short summary of the issue" required />
    <Textarea name="details" label="Description" placeholder="Share steps to reproduce or order/account ID..." rows="3" required />
    <Checkbox name="urgent" label="Request immediate escalation to an on-call engineer" />
    <Button label="Submit Ticket" variant="primary" type="submit" fullWidth />
  </Form>
</Card>`,
    schemaFields: [
      { key: 'heading', type: 'string', description: 'Card title shown above the form', required: false },
      { key: 'subtitle', type: 'string', description: 'Short instruction text for the visitor', required: false },
      { key: 'queueTag', type: 'string', description: 'Support team badge label', required: false },
      { key: 'prefillEmail', type: 'string', description: 'Pre-filled email address if known', required: false },
    ],
    defaultExample: {
      heading: 'Open a Support Ticket',
      subtitle: 'Fill in the details below and our support team will follow up right away.',
      queueTag: 'Priority Desk',
      prefillEmail: '',
    },
    namedExamples: [
      {
        id: 'prefilled_vip',
        name: 'Pre-filled Customer',
        data: {
          heading: 'Account Escalation Ticket',
          subtitle: 'Confirm your issue summary so we can route it to your dedicated CSM.',
          queueTag: 'Enterprise SLA',
          prefillEmail: 'jordan@acme.io',
        },
      },
    ],
  },
  {
    id: 'book_demo_card',
    name: 'Book a Demo Card',
    description: 'Schedules a tailored product walkthrough with date picker and team size.',
    category: 'Scheduling',
    code: `<Card>
  <Col gap="4">
    <Badge label="Live Walkthrough" variant="success" />
    <Title value="{{title}}" size="md" />
    <Text size="sm" muted>{{description}}</Text>
  </Col>
  <Divider />
  <Form onSubmitMessage="Book demo request: name={{fullName}}, email={{workEmail}}, teamSize={{teamSize}}, date={{preferredDate}}">
    <Input name="fullName" label="Full Name" placeholder="Jordan Lee" required />
    <Input name="workEmail" label="Work Email" type="email" placeholder="jordan@company.com" required />
    <Row gap="8">
      <Select name="teamSize" label="Team Size" defaultValue="10-50">
        <Option value="1-10" label="1 - 10 people" />
        <Option value="10-50" label="10 - 50 people" />
        <Option value="50+" label="50+ people" />
      </Select>
      <DatePicker name="preferredDate" label="Preferred Date" required />
    </Row>
    <Button label="Request Demo Slot" variant="primary" type="submit" fullWidth />
  </Form>
</Card>`,
    schemaFields: [
      { key: 'title', type: 'string', description: 'Demo card headline', required: false },
      { key: 'description', type: 'string', description: 'Short value proposition', required: false },
    ],
    defaultExample: {
      title: 'Schedule a 20-Min Live Demo',
      description: 'See how Cadence automates customer conversations and custom actions across your stack.',
    },
    namedExamples: [],
  },
  {
    id: 'plan_recommendation',
    name: 'Plan Recommendation',
    description: 'Highlights a recommended pricing tier with features in Markdown and CTAs.',
    category: 'Display',
    code: `<Card>
  <Row justify="between" align="center">
    <Title value="{{planName}}" size="lg" />
    <Badge label="{{badgeText}}" variant="success" />
  </Row>
  <Row align="baseline" gap="4">
    <Title value="{{price}}" size="lg" />
    <Text size="xs" muted>/ {{cadence}}</Text>
  </Row>
  <Divider />
  <Markdown content="{{highlights}}" />
  <Spacer size="4" />
  <Row gap="8">
    <Button label="Choose {{planName}}" variant="primary" action="send_message" message="I would like to get started with the {{planName}} plan" fullWidth />
    <Button label="Compare all plans" variant="outline" action="open_url" url="{{pricingUrl}}" />
  </Row>
</Card>`,
    schemaFields: [
      { key: 'planName', type: 'string', description: 'Recommended plan name', required: true },
      { key: 'badgeText', type: 'string', description: 'Badge label (e.g. Best Fit)', required: false },
      { key: 'price', type: 'string', description: 'Formatted price string', required: true },
      { key: 'cadence', type: 'string', description: 'Billing cadence (month / year)', required: false },
      { key: 'highlights', type: 'string', description: 'Markdown bullet summary', required: false },
      { key: 'pricingUrl', type: 'string', description: 'Pricing page link', required: false },
    ],
    defaultExample: {
      planName: 'Growth Plan',
      badgeText: 'Recommended',
      price: '$199',
      cadence: 'month',
      highlights: '- **5 AI Agents** with custom widgets & API actions\n- **50,000 monthly credits** & priority crawling\n- **Slack, Zendesk & HubSpot** native handoffs',
      pricingUrl: 'https://example.com/pricing',
    },
    namedExamples: [],
  },
];
