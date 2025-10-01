
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default function PolicyPage() {
  return (
    <div className="container max-w-4xl py-12">
        <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: September 23, 2025</p>
        <div className="space-y-8">
            <section>
                <h2 className="text-2xl font-semibold mb-2">Introduction</h2>
                <p>
                    Welcome to Creativerse Store. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you as to how we look after your personal data when you visit our website (regardless of where you visit it from) and tell you about your privacy rights and how the law protects you.
                </p>
            </section>
            
            <Separator />

            <section>
                <h2 className="text-2xl font-semibold mb-2">1. The data we collect about you</h2>
                <p>
                    Personal data, or personal information, means any information about an individual from which that person can be identified. We may collect, use, store and transfer different kinds of personal data about you which we have grouped together as follows:
                </p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                    <li><strong>Identity Data</strong> includes first name, last name, username or similar identifier.</li>
                    <li><strong>Contact Data</strong> includes billing address, delivery address, email address and telephone numbers.</li>
                    <li><strong>Financial Data</strong> includes payment card details (processed securely by our payment gateway).</li>
                    <li><strong>Transaction Data</strong> includes details about payments to and from you and other details of products you have purchased from us.</li>
                </ul>
            </section>

            <Separator />
            
            <section>
                <h2 className="text-2xl font-semibold mb-2">2. How we use your personal data</h2>
                <p>
                    We will only use your personal data when the law allows us to. Most commonly, we will use your personal data in the following circumstances:
                </p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Where we need to perform the contract we are about to enter into or have entered into with you (e.g., to process your order).</li>
                    <li>Where it is necessary for our legitimate interests (or those of a third party) and your interests and fundamental rights do not override those interests.</li>
                    <li>Where we need to comply with a legal or regulatory obligation.</li>
                </ul>
            </section>
            
            <Separator />

             <section>
                <h2 className="text-2xl font-semibold mb-2">3. Data Security</h2>
                <p>
                    We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used or accessed in an unauthorised way, altered or disclosed. In addition, we limit access to your personal data to those employees, agents, contractors and other third parties who have a business need to know.
                </p>
            </section>

             <Separator />

            <section>
                <h2 className="text-2xl font-semibold mb-2">4. Your legal rights</h2>
                <p>
                    Under certain circumstances, you have rights under data protection laws in relation to your personal data. These include the right to request access to, correction of, or erasure of your personal data.
                </p>
            </section>
        </div>
    </div>
  );
}
